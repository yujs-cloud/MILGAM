"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FeedbackModal } from "@/components/FeedbackPrompt";
import { ResultCard } from "@/components/ResultCard";
import {
  BottomCTA,
  Card,
  EmptyCourse,
  Field,
  LinkButton,
  Loading,
  PageTitle,
  SectionTitle,
  Select,
  btnPrimary,
  btnSecondary,
  inputAuto,
  inputCls,
} from "@/components/ui";
import { WEEKDAY_LABELS, addDays, diffDays, formatDate, formatMinutes, formatStudyTime, todayISO } from "@/lib/date";
import {
  HEAVY_DAILY_MINUTES,
  SUGGESTED_DAILY_MINUTES,
  planByDaily,
  maxDailyAmount,
  planByDeadline,
  requiredPerDay,
  speedNote,
  totalMinutes,
  type PlanResult,
} from "@/lib/plan";
import { applyAssignments, remainingLectures } from "@/lib/reschedule";
import { startNewCourse, updateState, useAppState } from "@/lib/store";
import type { AppState, Conditions, Mode } from "@/lib/types";
export default function SimulatePage() {
  const { state, ready } = useAppState();
  if (!ready) return <Loading />;
  if (!state.course) return <EmptyCourse />;
  return <Simulator state={state} />;
}

const SPEEDS = [1, 1.25, 1.5, 1.75, 2];
const round1 = (n: number) => String(Math.round(n * 10) / 10);

function Simulator({ state }: { state: AppState }) {
  const router = useRouter();
  const today = useMemo(() => todayISO(), []);
  const course = state.course!;
  const [c, setC] = useState<Conditions>(() => ({
    ...state.conditions,
    targetDate: state.conditions.targetDate ?? addDays(today, 30),
  }));
  const set = (p: Partial<Conditions>) => setC((prev) => ({ ...prev, ...p }));
  const [editing, setEditing] = useState(false);
  const [asking, setAsking] = useState(false); // 계획을 확정한 직후 피드백 창

  const remaining = useMemo(() => remainingLectures(course), [course]);
  const unit = c.dailyAmount.unit;
  const unitLabel = unit === "lectures" ? "강" : "분";
  const target = c.targetDate ?? addDays(today, 30);
  const targetValid = diffDays(today, target) >= 0;

  const sim = useMemo(() => {
    const byDaily = planByDaily(remaining, c, today);
    const need = targetValid ? requiredPerDay(remaining, c, today, target) : null;
    // 강의 수가 공부하는 날보다 적으면(하루 1강도 안 되면) 공부 요일마다 1강씩 앞에서부터 채운다.
    // 하루 분량을 "약 8분"처럼 쪼개 말하면 실제 일정(1강 15분)과 달라서 헷갈린다.
    const sparse = !!need && need.lecturesPerDay < 1;
    const byDeadline: PlanResult | null = !targetValid
      ? null
      : sparse
        ? planByDaily(remaining, { ...c, weekdayAmounts: undefined, dailyAmount: { unit: "lectures", value: 1 } }, today)
        : planByDeadline(remaining, c, today, target);
    const suggested = planByDaily(remaining, { ...c, weekdayAmounts: undefined, dailyAmount: { unit: "minutes", value: SUGGESTED_DAILY_MINUTES } }, today);
    return { byDaily, byDeadline, need, suggested, sparse };
  }, [remaining, c, today, target, targetValid]);

  const active: PlanResult | null =
    c.mode === "deadline" ? sim.byDeadline : sim.byDaily.endDate ? sim.byDaily : null;

  // 하루 총 시간(수강 + 복습) 경고
  const perDayMinutes =
    c.mode === "deadline"
      ? (sim.need?.minutesPerDay ?? 0)
      : unit === "minutes"
        ? maxDailyAmount(c)
        : sim.byDaily.days.length
          ? Math.max(...sim.byDaily.days.map((d) => d.lectureMinutes))
          : 0;
  const totalPerDay = perDayMinutes + c.reviewMinutes;
  const heavy = totalPerDay > HEAVY_DAILY_MINUTES;

  const dailyEnd = sim.byDaily.endDate;
  const diff = dailyEnd && targetValid ? diffDays(dailyEnd, target) : null; // +면 목표일보다 일찍
  const allDone = remaining.length === 0;

  const needText = sim.need
    ? unit === "lectures"
      ? `하루 약 ${round1(sim.need.lecturesPerDay)}강`
      : `하루 약 ${Math.ceil(sim.need.minutesPerDay)}분`
    : "";

  const confirm = () => {
    if (!active || !active.endDate) return;
    const assign: Record<string, string> = {};
    for (const d of active.days) for (const id of d.ids) assign[id] = d.date;
    const endDate = active.endDate;
    updateState((s) => ({
      ...s,
      conditions: c,
      course: applyAssignments(s.course!, assign),
      plan: { confirmedAt: new Date().toISOString(), expectedEndDate: endDate },
    }));
    setAsking(true); // 계획은 위에서 저장됐다. 피드백 창을 닫으면 진도 관리로 넘어간다
  };

  // 결과 카드는 "조건 → 결과" 문장처럼 읽히게 만든다
  let notice: string | null = null;
  if (c.studyDays.length === 0) notice = "공부할 요일을 1개 이상 골라 주세요.";
  else if (c.mode === "deadline") {
    if (!targetValid) notice = "끝낼 날짜는 오늘 이후로 골라 주세요.";
    else if (!sim.need) notice = "그날까지 공부할 수 있는 요일이 없어요. 날짜나 공부 요일을 바꿔 주세요.";
  } else if (!dailyEnd) notice = "하루 분량을 1 이상으로 입력해 주세요.";
  if (!notice && !active?.endDate) notice = "계획을 만들 수 없어요. 조건을 확인해 주세요.";

  const planEnd = active?.endDate ?? null;
  const planStartsFrom = active?.days.slice(0, 5) ?? [];
  const extraDays = (active?.days.length ?? 0) - planStartsFrom.length;

  const daysText =
    c.studyDays.length === 7
      ? "매일"
      : [1, 2, 3, 4, 5].every((d) => c.studyDays.includes(d)) && c.studyDays.length === 5
        ? "평일"
        : c.studyDays.map((d) => WEEKDAY_LABELS[d]).join("·");
  const detailSummary = `${daysText} · ${c.playbackSpeed}배속${c.reviewMinutes > 0 ? ` · 복습 ${c.reviewMinutes}분` : ""}`;
  const conditionSummary = `${c.mode === "deadline" ? `${formatDate(target)}까지` : c.weekdayAmounts ? "요일별 분량" : `하루 ${c.dailyAmount.value}${unitLabel}`} · ${detailSummary}`;
  // 결과를 못 만들 때(요일 0개 등)는 고칠 수 있도록 자동으로 펼친다
  const showEditor = editing || !!notice;

  if (allDone)
    return (
      <div>
        <PageTitle sub={`${course.title} · 강의 ${course.lectures.length}개를 모두 들었어요. 새 강의를 등록하면 계획을 다시 만들 수 있어요.`}>
          모든 강의를 완강했어요
        </PageTitle>
        <div className="space-y-2">
          <LinkButton href="/dashboard">완강한 강의 보기</LinkButton>
          <button
            onClick={() => {
              startNewCourse();
              router.push("/register");
            }}
            className={btnSecondary}
          >
            새 강의 등록하기
          </button>
        </div>
      </div>
    );

  return (
    <div>
      <PageTitle
        sub={`${course.title} · 남은 ${remaining.length}강, 약 ${formatMinutes(totalMinutes(remaining, c.playbackSpeed))}${c.playbackSpeed !== 1 ? ` (${c.playbackSpeed}배속 기준)` : ""}`}
      >
        완강 시뮬레이션
      </PageTitle>

      {/* 계획 방식: 결과 카드를 읽으려면 어느 쪽인지 바로 보여야 해서 접지 않고 맨 위에 둔다 */}
      <div role="radiogroup" aria-label="계획 방식" className="mb-5 grid grid-cols-2 rounded-lg bg-bg p-1 text-sm">
        {(
          [
            ["deadline", "끝낼 날짜로 정하기"],
            ["daily", "하루 분량으로 정하기"],
          ] as [Mode, string][]
        ).map(([m, label]) => (
          <button
            key={m}
            role="radio"
            aria-checked={c.mode === m}
            onClick={() => set({ mode: m })}
            className={`h-10 rounded-md font-semibold transition-colors ${c.mode === m ? "bg-white text-ink shadow-sm" : "text-ink-soft"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 결과가 먼저. 기본값(30일 뒤·매일·1배속)으로 계산된 계획이 바로 보인다 */}
      {notice ? (
        <Card>
          <Notice>{notice}</Notice>
        </Card>
      ) : c.mode === "deadline" && sim.need ? (
        <>
          <ResultCard
            name={course.title}
            count={`남은 ${remaining.length}강`}
            lead={`${formatDate(target)}까지 끝내려면`}
            hero={sim.sparse ? "하루 1강씩" : `하루 약 ${round1(sim.need.lecturesPerDay)}강씩`}
            heroTail="수강"
            sub={`${planEnd ? `${formatDate(planEnd)}에 끝나요 · ` : ""}${active?.days.length ?? sim.need.studyDayCount}일 공부해요`}
          />
        </>
      ) : (
        dailyEnd && (
          <ResultCard
            name={course.title}
            count={`남은 ${remaining.length}강`}
            lead={c.weekdayAmounts ? "요일별 분량대로 들으면" : `하루 ${c.dailyAmount.value}${unitLabel}씩 들으면`}
            hero={formatDate(dailyEnd)}
            heroTail="완강"
            sub={`${diffDays(today, dailyEnd) + 1}일 걸려요${unit === "lectures" ? ` (하루 약 ${formatMinutes(perDayMinutes)})` : ""}`}
          />
        )
      )}

      {!notice && heavy && (
        <div role="alert" className="-mt-1 mb-4 rounded-lg bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">
          하루 약 {formatMinutes(totalPerDay)} 공부해야 해서 부담이 클 수 있어요.
          {sim.suggested.endDate
            ? ` 하루 ${SUGGESTED_DAILY_MINUTES}분이라면 ${formatDate(sim.suggested.endDate)}에 끝나요.`
            : " 날짜를 늦추거나 공부 요일을 늘려 보세요."}
        </div>
      )}

      {/* 조건 바꾸기: 처음엔 접혀 있다. 결과를 먼저 보고, 마음에 안 들 때만 연다 */}
      <Card>
        <button
          type="button"
          onClick={() => setEditing((v) => !v)}
          aria-expanded={showEditor}
          className="flex w-full items-center justify-between gap-2 text-left text-sm"
        >
          <span>
            <span className="font-semibold">조건 바꾸기</span>
            <span className="ml-2 text-ink-soft">{conditionSummary}</span>
          </span>
          <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 text-ink-mute transition-transform ${showEditor ? "rotate-90" : ""}`}>
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>

        {showEditor && (
          <div className="mt-5 space-y-5 border-t border-line pt-5">
            {c.mode === "deadline" ? (
              <Field label="언제까지 끝낼까요?">
                <input
                  type="date"
                  min={today}
                  className={inputCls}
                  value={target}
                  onChange={(e) => e.target.value && set({ targetDate: e.target.value })}
                />
              </Field>
            ) : (
              <div>
                <span className="mb-2 block text-[13px] font-medium text-ink-soft">하루에 얼마나 들을까요?</span>
                <div className="flex gap-2">
                  <input
                    aria-label="하루 분량"
                    type="number"
                    min={1}
                    className={`${inputAuto} min-w-0 flex-1`}
                    value={c.dailyAmount.value || ""}
                    onChange={(e) => set({ dailyAmount: { ...c.dailyAmount, value: Number(e.target.value) } })}
                  />
                  <Select
                    aria-label="분량 단위"
                    className="w-28 shrink-0"
                    value={unit}
                    onChange={(e) =>
                      set({
                        dailyAmount:
                          e.target.value === "lectures"
                            ? { unit: "lectures", value: 2 }
                            : { unit: "minutes", value: 60 },
                        weekdayAmounts: undefined, // 단위가 바뀌면 요일별 분량은 다시 정한다
                      })
                    }
                  >
                    <option value="lectures">강</option>
                    <option value="minutes">분</option>
                  </Select>
                </div>
                <label className="mt-3 flex min-h-10 cursor-pointer items-center gap-2 text-sm text-ink-soft">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-milgam-500"
                    checked={!!c.weekdayAmounts}
                    onChange={(e) =>
                      set({
                        weekdayAmounts: e.target.checked
                          ? Object.fromEntries(c.studyDays.map((d) => [d, c.dailyAmount.value]))
                          : undefined,
                      })
                    }
                  />
                  요일마다 다르게 정하기
                </label>
                {c.weekdayAmounts && (
                  <ul className="mt-2 space-y-2">
                    {c.studyDays.map((d) => (
                      <li key={d} className="flex items-center gap-3">
                        <span className="w-8 text-sm font-semibold">{WEEKDAY_LABELS[d]}</span>
                        <input
                          aria-label={`${WEEKDAY_LABELS[d]}요일 분량`}
                          type="number"
                          min={0}
                          className={`${inputAuto} min-w-0 flex-1`}
                          value={c.weekdayAmounts?.[d] ?? c.dailyAmount.value}
                          onChange={(e) =>
                            set({ weekdayAmounts: { ...c.weekdayAmounts, [d]: Math.max(0, Number(e.target.value)) } })
                          }
                        />
                        <span className="w-6 text-sm text-ink-soft">{unitLabel}</span>
                      </li>
                    ))}
                    <li className="text-xs text-ink-mute">0을 넣으면 그 요일은 쉬어요.</li>
                  </ul>
                )}
              </div>
            )}

            <div>
              <span className="mb-2 block text-[13px] font-medium text-ink-soft">공부할 요일</span>
              <div className="flex justify-between" role="group" aria-label="공부할 요일">
                {WEEKDAY_LABELS.map((w, i) => {
                  const on = c.studyDays.includes(i);
                  return (
                    <button
                      key={w}
                      aria-pressed={on}
                      onClick={() => set({ studyDays: on ? c.studyDays.filter((d) => d !== i) : [...c.studyDays, i].sort() })}
                      className={`h-10 w-10 rounded-full text-sm font-semibold transition-colors ${on ? "bg-milgam-500 text-white" : "bg-bg text-ink-mute"}`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="재생 배속">
                <Select value={c.playbackSpeed} onChange={(e) => set({ playbackSpeed: Number(e.target.value) })}>
                  {SPEEDS.map((s) => (
                    <option key={s} value={s}>
                      {s}배속
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="하루 복습 (분)">
                <input type="number" min={0} className={inputCls} value={c.reviewMinutes || ""} placeholder="0" onChange={(e) => set({ reviewMinutes: Math.max(0, Number(e.target.value)) })} />
              </Field>
            </div>
          </div>
        )}
      </Card>

      {/* 4. 이 계획의 처음 며칠 */}
      {!notice && planStartsFrom.length > 0 && (
        <Card>
          <SectionTitle hint={speedNote(remaining, c.playbackSpeed)}>이렇게 시작해요</SectionTitle>
          <ul>
            {planStartsFrom.map((d) => (
              <li key={d.date} className="flex items-center justify-between border-t border-line py-3 first:border-t-0 first:pt-0">
                <span className="text-[15px] font-semibold">{formatDate(d.date)}</span>
                <span className="text-sm text-ink-soft">
                  강의 {d.ids.length}개 · {formatStudyTime(d.lectureMinutes, c.reviewMinutes)}
                </span>
              </li>
            ))}
          </ul>
          {extraDays > 0 && <p className="mt-3 text-xs text-ink-mute">외 {extraDays}일은 확정하면 진도 관리에서 볼 수 있어요.</p>}
        </Card>
      )}

      {asking && (
        <FeedbackModal where="simulate" resultKey={`${c.mode}|${planEnd}`} onClose={() => router.push("/dashboard")} />
      )}

      <BottomCTA>
        <button onClick={confirm} disabled={!planEnd || !!notice} className={btnPrimary}>
          {planEnd && !notice ? `${formatDate(planEnd)} 완강 · 이 계획으로 확정` : "이 계획으로 확정"}
        </button>
      </BottomCTA>
    </div>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg bg-amber-50 px-4 py-3 text-[13px] leading-relaxed text-amber-900">{children}</p>;
}
