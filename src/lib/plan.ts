import type { Conditions, Lecture } from "./types";
import { addDays, diffDays, weekday } from "./date";

export const MAX_DAYS = 3650;
export const HEAVY_DAILY_MINUTES = 240; // 하루 4시간 초과 시 경고
export const SUGGESTED_DAILY_MINUTES = 120;

export type DayPlan = {
  date: string;
  ids: string[];
  lectureMinutes: number; // 배속 적용된 실제 수강 시간
};

export type PlanResult = {
  days: DayPlan[];
  endDate: string | null; // 마지막 학습일. 완강 불가면 null
};

/** 배속을 반영한 실제 수강 시간(분) */
export const effectiveMinutes = (l: Lecture, speed: number) =>
  l.durationMinutes / speed;

/** 계획 배분에 쓰는 가중치: 강의 수 기준이면 1, 시간 기준이면 실제 수강 시간 */
const weightOf = (l: Lecture, c: Conditions) =>
  c.dailyAmount.unit === "lectures" ? 1 : effectiveMinutes(l, c.playbackSpeed);

/** 배속으로 들을 때의 시간이라는 설명. 배속이 1이면 필요 없다 */
export function speedNote(ls: Lecture[], speed: number): string | undefined {
  if (speed === 1 || ls.length === 0) return undefined;
  const lengths = new Set(ls.map((l) => l.durationMinutes));
  const what = lengths.size === 1 ? `${[...lengths][0]}분짜리 강의를` : "강의 원래 길이를";
  return `${what} ${speed}배속으로 들을 때의 시간이에요.`;
}

export const totalMinutes = (ls: Lecture[], speed: number) =>
  ls.reduce((s, l) => s + effectiveMinutes(l, speed), 0);

export function studyDatesBetween(
  start: string,
  end: string,
  studyDays: number[],
): string[] {
  const n = Math.min(diffDays(start, end), MAX_DAYS);
  const out: string[] = [];
  for (let i = 0; i <= n; i++) {
    const d = addDays(start, i);
    if (studyDays.includes(weekday(d))) out.push(d);
  }
  return out;
}

/** 그 날짜의 하루 분량. 요일별로 다르게 정했으면 그 요일 값을 쓴다 */
export const amountOn = (c: Conditions, date: string): number =>
  c.weekdayAmounts?.[weekday(date)] ?? c.dailyAmount.value;

/** 공부 요일 중 분량이 가장 큰 날의 분량 */
export const maxDailyAmount = (c: Conditions): number =>
  Math.max(0, ...c.studyDays.map((d) => c.weekdayAmounts?.[d] ?? c.dailyAmount.value));

/** 하루 학습량(강의 수 or 시간)을 정해 놓고 앞에서부터 채우는 방식 → 예상 완강일 */
export function planByDaily(
  lectures: Lecture[],
  c: Conditions,
  start: string,
): PlanResult {
  const days: DayPlan[] = [];
  if (lectures.length === 0) return { days, endDate: null };
  if (!c.studyDays.length || !(maxDailyAmount(c) > 0)) return { days, endDate: null };

  let idx = 0;
  for (let i = 0; i <= MAX_DAYS && idx < lectures.length; i++) {
    const date = addDays(start, i);
    if (!c.studyDays.includes(weekday(date))) continue;
    const cap = amountOn(c, date);
    if (!(cap > 0)) continue; // 분량을 0으로 정한 요일은 쉰다

    const ids: string[] = [];
    let used = 0;
    let minutes = 0;
    while (idx < lectures.length) {
      const l = lectures[idx];
      const w = weightOf(l, c);
      // 한 강의가 하루 한도보다 길어도 하루에 최소 1강은 배정한다
      if (ids.length > 0 && used + w > cap + 1e-9) break;
      ids.push(l.id);
      used += w;
      minutes += effectiveMinutes(l, c.playbackSpeed);
      idx++;
    }
    days.push({ date, ids, lectureMinutes: minutes });
  }

  return {
    days,
    endDate: idx >= lectures.length ? days[days.length - 1].date : null,
  };
}

/** 목표일까지 하루 분량이 균등해지도록 나누는 방식. 목표일 안에 학습일이 없으면 null */
export function planByDeadline(
  lectures: Lecture[],
  c: Conditions,
  start: string,
  target: string,
): PlanResult | null {
  const dates = studyDatesBetween(start, target, c.studyDays);
  if (dates.length === 0) return null;
  if (lectures.length === 0) return { days: [], endDate: null };

  const total = lectures.reduce((s, l) => s + weightOf(l, c), 0);
  const buckets: DayPlan[] = dates.map((date) => ({
    date,
    ids: [],
    lectureMinutes: 0,
  }));

  let cum = 0;
  for (const l of lectures) {
    const w = weightOf(l, c);
    const mid = cum + w / 2;
    const di = Math.min(dates.length - 1, Math.floor((mid / total) * dates.length));
    buckets[di].ids.push(l.id);
    buckets[di].lectureMinutes += effectiveMinutes(l, c.playbackSpeed);
    cum += w;
  }

  const days = buckets.filter((b) => b.ids.length > 0);
  return { days, endDate: days.length ? days[days.length - 1].date : null };
}

/** 목표일 기준 하루 평균 필요량 */
export function requiredPerDay(
  lectures: Lecture[],
  c: Conditions,
  start: string,
  target: string,
) {
  const dates = studyDatesBetween(start, target, c.studyDays);
  if (dates.length === 0 || lectures.length === 0) return null;
  const lectureMinutes = totalMinutes(lectures, c.playbackSpeed);
  return {
    studyDayCount: dates.length,
    lecturesPerDay: lectures.length / dates.length,
    minutesPerDay: lectureMinutes / dates.length,
  };
}

/** 남은 분량이 줄어드는 곡선(차트용). 시작점 포함 */
export function remainingSeries(
  lectures: Lecture[],
  c: Conditions,
  start: string,
  plan: PlanResult,
) {
  let remaining = lectures.reduce((s, l) => s + weightOf(l, c), 0);
  const byId = new Map(lectures.map((l) => [l.id, l]));
  const points = [{ x: 0, y: remaining }];
  for (const d of plan.days) {
    for (const id of d.ids) {
      const l = byId.get(id);
      if (l) remaining -= weightOf(l, c);
    }
    points.push({ x: diffDays(start, d.date) + 1, y: Math.max(0, remaining) });
  }
  return points;
}

/** 하루 N강(또는 N분)일 때 예상 완강일들을 비교하는 시나리오 */
export function scenarioOptions(unit: Conditions["dailyAmount"]["unit"]) {
  return unit === "lectures" ? [1, 2, 3, 5] : [30, 60, 90, 120];
}
