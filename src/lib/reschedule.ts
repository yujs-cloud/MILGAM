import type { Conditions, Course, Lecture } from "./types";
import { addDays, diffDays, weekday } from "./date";
import { planByDaily, planByDeadline } from "./plan";

export type RescheduleOption = "keepDeadline" | "keepPace" | "batch";

export type RescheduleResult =
  | { ok: true; assign: Record<string, string>; endDate: string; todayCount: number }
  | { ok: false; reason: string };

/**
 * 사용자가 직접 정한 목표일. "끝낼 날짜로 정하기"로 만든 계획일 때만 목표일로 친다.
 * (시작할 때 앱이 채워 두는 30일 뒤 기본값은 사용자가 정한 날짜가 아니다)
 */
export const chosenTarget = (c: Conditions): string | undefined =>
  c.mode === "deadline" ? c.targetDate : undefined;

export const remainingLectures =(course: Course): Lecture[] =>
  course.lectures.filter((l) => !l.isCompleted).sort((a, b) => a.order - b.order);

export const overdueLectures = (course: Course, today: string): Lecture[] =>
  remainingLectures(course).filter((l) => l.plannedDate && l.plannedDate < today);

export const currentEndDate = (course: Course): string | null => {
  const rem = remainingLectures(course);
  if (rem.length === 0 || rem.some((l) => !l.plannedDate)) return null;
  return rem.reduce((m, l) => (l.plannedDate! > m ? l.plannedDate! : m), "");
};

/** 오늘 이후 첫 주말 (기본 몰아넣기 날짜) */
export function nextWeekend(today: string): string {
  for (let i = 1; i <= 7; i++) {
    const d = addDays(today, i);
    const w = weekday(d);
    if (w === 0 || w === 6) return d;
  }
  return addDays(today, 1);
}

export function reschedule(
  course: Course,
  c: Conditions,
  option: RescheduleOption,
  today: string,
  batchDate: string,
): RescheduleResult {
  const rem = remainingLectures(course);
  if (rem.length === 0) return { ok: false, reason: "남은 강의가 없어요." };

  const toResult = (days: { date: string; ids: string[] }[], endDate: string) => {
    const assign: Record<string, string> = {};
    for (const d of days) for (const id of d.ids) assign[id] = d.date;
    const todayCount = days.find((d) => d.date === today)?.ids.length ?? 0;
    return { ok: true as const, assign, endDate, todayCount };
  };

  if (option === "keepDeadline") {
    const target = chosenTarget(c);
    if (!target || diffDays(today, target) < 0)
      return { ok: false, reason: "유지할 목표일이 없거나 이미 지났어요. 완강 시뮬레이션에서 목표일을 다시 정해 주세요." };
    const plan = planByDeadline(rem, c, today, target);
    if (!plan || !plan.endDate)
      return { ok: false, reason: "목표일까지 학습 가능한 요일이 없어요." };
    return toResult(plan.days, plan.endDate);
  }

  if (option === "keepPace") {
    const plan = planByDaily(rem, c, today);
    if (!plan.endDate)
      return { ok: false, reason: "하루 학습량 또는 학습 요일 설정을 확인해 주세요." };
    return toResult(plan.days, plan.endDate);
  }

  // batch: 밀린 강의만 지정한 날짜에 몰아넣고 나머지는 기존 계획 유지
  const overdue = overdueLectures(course, today);
  if (overdue.length === 0) return { ok: false, reason: "밀린 강의가 없어요." };
  if (batchDate < today) return { ok: false, reason: "오늘 이후 날짜를 선택해 주세요." };
  const assign: Record<string, string> = {};
  for (const l of overdue) assign[l.id] = batchDate;
  let end = batchDate;
  for (const l of rem) {
    if (!assign[l.id] && l.plannedDate) {
      assign[l.id] = l.plannedDate;
      if (l.plannedDate > end) end = l.plannedDate;
    }
  }
  const todayCount = Object.values(assign).filter((d) => d === today).length;
  return { ok: true, assign, endDate: end, todayCount };
}

export function applyAssignments(course: Course, assign: Record<string, string>): Course {
  return {
    ...course,
    lectures: course.lectures.map((l) =>
      l.isCompleted ? l : { ...l, plannedDate: assign[l.id] ?? l.plannedDate },
    ),
  };
}
