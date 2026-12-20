"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CompletedHistory } from "@/components/CompletedHistory";
import { Basket, Slice } from "@/components/Orange";
import {
  Card,
  EmptyCourse,
  LinkButton,
  Loading,
  PageTitle,
  SectionTitle,
  btnPrimary,
  btnSecondary,
  btnTint,
  inputCls,
} from "@/components/ui";
import { speedNote } from "@/lib/plan";
import { WEEKDAY_LABELS, addDays, diffDays, formatDate, formatMinutes, todayISO, weekday } from "@/lib/date";
import {
  applyAssignments,
  chosenTarget,
  currentEndDate,
  nextWeekend,
  overdueLectures,
  remainingLectures,
  reschedule,
  type RescheduleOption,
} from "@/lib/reschedule";
import { resetState, startNewCourse, updateState, useAppState } from "@/lib/store";
import type { AppState, Lecture } from "@/lib/types";

export default function DashboardPage() {
  const { state, ready } = useAppState();
  if (!ready) return <Loading />;
  // /dashboard?demo=overdue : "강의가 밀리면 이런 화면이 돼요"를 가상 강의로 미리 보여 주는 예시 화면.
  // 저장된 내 강의와 계획은 바뀌지 않는다
  if (new URLSearchParams(window.location.search).get("demo") === "overdue") {
    return (
      <>
        <div className="mb-3 rounded-2xl bg-bg px-4 py-3 text-[13px] leading-relaxed text-ink-soft">
          <b className="font-semibold text-ink">예시 화면이에요.</b> 강의가 밀리면 이렇게 바뀌어요. 가상의 강의라서 눌러도 내 강의와 계획은 바뀌지 않아요.
          <br />
          <a href="/dashboard" className="mt-1 inline-block font-semibold text-milgam-700 underline underline-offset-4">
            ← 내 진도 관리로 돌아가기
          </a>
        </div>
        <Dashboard state={demoOverdueState(state)} demo />
      </>
    );
  }
  if (!state.course)
    return (
      <>
        <EmptyCourse />
        <div className="mt-8">
          <CompletedHistory history={state.history} />
        </div>
      </>
    );
  return <Dashboard state={state} />;
}

/** 예시 화면용 가상 상태: 8강 중 3강 수강, 어제·그제 분량 3강을 못 들었고 오늘 계획은 없음 */
function demoOverdueState(real: AppState): AppState {
  const today = todayISO();
  const planned = [
    addDays(today, -6),
    addDays(today, -5),
    addDays(today, -4),
    addDays(today, -2),
    addDays(today, -1),
    addDays(today, -1),
    addDays(today, 2),
    addDays(today, 3),
  ];
  return {
    ...real,
    // 내 설정(배속·복습 시간 등)이 섞이지 않게 예시 전용 조건을 쓴다. 세 가지 재조정 방법이 모두 켜진다
    conditions: {
      mode: "deadline",
      targetDate: addDays(today, 10),
      dailyAmount: { unit: "lectures", value: 2 },
      studyDays: [0, 1, 2, 3, 4, 5, 6],
      playbackSpeed: 1,
      reviewMinutes: 0,
    },
    course: {
      title: "토익 스피킹 (예시)",
      source: "manual",
      lectures: planned.map((plannedDate, i) => ({
        id: `demo${i}`,
        order: i + 1,
        title: `${i + 1}강`,
        durationMinutes: 30,
        isCompleted: i < 3,
        plannedDate,
      })),
    },
    plan: { confirmedAt: new Date().toISOString(), expectedEndDate: addDays(today, 3) },
  };
}

function toggleLecture(id: string) {
  if (id.startsWith("demo")) return; // 예시 강의는 체크해도 바뀌지 않는다
  updateState((s) => {
    if (!s.course) return s;
    const lectures = s.course.lectures.map((l) => (l.id === id ? { ...l, isCompleted: !l.isCompleted } : l));
    const allDone = lectures.length > 0 && lectures.every((l) => l.isCompleted);
    return {
      ...s,
      course: { ...s.course, lectures, completedAt: allDone ? (s.course.completedAt ?? todayISO()) : undefined },
    };
  });
}

function Dashboard({ state, demo = false }: { state: AppState; demo?: boolean }) {
  const course = state.course!;
  const c = state.conditions;
  const speed = c.playbackSpeed || 1;
  const reviewNote = c.reviewMinutes > 0 ? ` + 복습 ${c.reviewMinutes}분` : "";
  const today = useMemo(() => todayISO(), []);
  const [showAllDays, setShowAllDays] = useState(false);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  const all = course.lectures;
  const doneCount = all.filter((l) => l.isCompleted).length;
  const totalMin = all.reduce((s, l) => s + l.durationMinutes, 0);
  const doneMin = all.filter((l) => l.isCompleted).reduce((s, l) => s + l.durationMinutes, 0);
  const pct = all.length ? (doneCount / all.length) * 100 : 0;
  const timePct = totalMin ? (doneMin / totalMin) * 100 : 0;

  const remaining = remainingLectures(course);
  const overdue = overdueLectures(course, today);
  const endDate = currentEndDate(course);
  const planned = remaining.length > 0 && remaining.every((l) => l.plannedDate);
  const unplanned = remaining.filter((l) => !l.plannedDate);

  const todays = all.filter((l) => l.plannedDate === today).sort((a, b) => a.order - b.order);
  const todayDone = todays.filter((l) => l.isCompleted).length;

  const upcoming = useMemo(() => {
    const map = new Map<string, Lecture[]>();
    for (const l of all) {
      if (l.plannedDate && l.plannedDate > today) {
        map.set(l.plannedDate, [...(map.get(l.plannedDate) ?? []), l]);
      }
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [all, today]);

  // 오늘 카드 문구: 쉬는 날 / 공부하는 날 / 오늘 분량을 끝낸 날에 따라 달라진다
  // 다음 공부일은 아직 안 들은 강의가 있는 날만 센다 (미리 체크해 둔 강의만 있는 날은 건너뜀)
  const nextEntry = upcoming.find(([, ls]) => ls.some((l) => !l.isCompleted));
  const nextCount = nextEntry ? nextEntry[1].filter((l) => !l.isCompleted).length : 0;
  const isTomorrow = nextEntry ? diffDays(today, nextEntry[0]) === 1 : false;
  const nextText = nextEntry ? (
    <>
      <b className="font-semibold text-ink">{isTomorrow ? "내일" : formatDate(nextEntry[0])}</b>
      {isTomorrow ? "" : "에"} 다시 강의 {nextCount}개 공부해요
    </>
  ) : null;
  const todayAllDone = todays.length > 0 && todayDone === todays.length;
  const hasOverdue = overdue.length > 0;
  const em = (s: string) => <span className="text-milgam-600">{s}</span>;
  const todayTitle =
    todays.length === 0 ? (
      hasOverdue ? (
        <>오늘 계획은 없지만 {em("밀린 강의")}가 있어요</>
      ) : (
        <>오늘은 {em("쉬는 날")}이에요</>
      )
    ) : todayAllDone ? (
      <>오늘 분량을 {em("다 들었어요")}</>
    ) : (
      <>오늘은 {em(`강의 ${todays.length}개`)} 들어요</>
    );
  const todayDesc =
    todays.length === 0
      ? hasOverdue
        ? "위의 밀린 강의부터 들어 보세요"
        : (nextText ?? "남은 강의 일정이 없어요")
      : todayAllDone
        ? (nextText ?? "수고했어요")
        : `${todayDone} / ${todays.length}개 완료 · ${formatMinutes(todays.reduce((s, l) => s + l.durationMinutes, 0) / speed)}${reviewNote}`;
  // 쉬는 날인 이유: 오늘이 공부 요일이 아닐 때 어떤 요일로 설정돼 있는지 알려 준다
  const todayNote =
    todays.length === 0 && !hasOverdue && c.studyDays.length > 0 && !c.studyDays.includes(weekday(today))
      ? `공부 요일이 ${c.studyDays.map((d) => WEEKDAY_LABELS[d]).join("·")}로 설정돼 있어요`
      : null;
  const finished = remaining.length === 0;
  const target = chosenTarget(c); // 직접 정한 목표일만. 기본값으로 채워진 날짜는 보여 주지 않는다
  const daysLeftToTarget = target ? diffDays(today, target) : null;

  if (finished)
    return (
      <div>
        <PageTitle sub="한 조각씩 모아 바구니를 가득 채웠어요.">{course.title} 완강!</PageTitle>
        <Card className="flex justify-center py-10">
          <Basket percent={100} size={150} />
        </Card>
        <Card>
          <SectionTitle hint={`강의 ${all.length}개 · 총 ${formatMinutes(totalMin)}`}>완강한 강의</SectionTitle>
          <LectureList lectures={[...all].sort((a, b) => a.order - b.order)} plain />
        </Card>
        <CompletedHistory history={state.history} title="이전에 완강한 강의" />
        <button
          onClick={() => {
            startNewCourse();
            router.push("/register");
          }}
          className={btnPrimary}
        >
          새 강의 등록하기
        </button>
        <div className="mt-2">
          <LinkButton href="/register" variant="secondary">
            강의 목록 보기·수정
          </LinkButton>
        </div>
        <ResetLink />
      </div>
    );

  return (
    <div>
      <PageTitle sub={`${formatDate(today)} · 오늘도 한 조각씩`}>{course.title}</PageTitle>

      {/* 밀린 강의: 있을 때만 맨 위에서 먼저 알려 준다. 버튼은 아래 진도 카드에 있는 그 버튼 */}
      {hasOverdue && (
        <Card tint>
          <SectionTitle hint="계획한 날짜가 지났지만 아직 듣지 않은 강의예요. 아래 '일정 재조정하기'로 남은 일정을 다시 맞출 수 있어요.">
            밀린 강의 {overdue.length}강이 있어요
          </SectionTitle>
          <LectureList lectures={overdue} today={today} showLate speed={speed} />
        </Card>
      )}

      {/* 전체 진도 */}
      <Card>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-ink-soft">전체 진도율</p>
            <p className="mt-1 text-[38px] font-bold leading-none tracking-tight text-milgam-600">{Math.round(pct)}%</p>
          </div>
          <Basket percent={pct} size={104} />
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-milgam-100" role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label="전체 진도율">
          <div className="h-full rounded-full bg-milgam-500 transition-all" style={{ width: `${pct}%` }} />
        </div>
        <dl className="mt-5 grid grid-cols-2 gap-y-4 text-sm">
          <Stat label="완료" value={`${doneCount} / ${all.length}강`} />
          <Stat label="남은 강의" value={`${remaining.length}강`} />
          <Stat label="시간 기준 진도" value={`${Math.round(timePct)}%`} />
          <Stat label="예상 완강일" value={endDate ? formatDate(endDate) : "미정"} />
        </dl>
        {target && daysLeftToTarget !== null && daysLeftToTarget >= 0 && (
          <p className="mt-4 text-xs text-ink-mute">
            목표일 {formatDate(target)} · D-{daysLeftToTarget}
            {endDate && endDate > target && <span className="ml-1 text-amber-700">예상 완강일이 목표일을 넘어요</span>}
          </p>
        )}
        {/* 재조정 버튼은 항상 이 자리. 밀리면 주황색으로 바뀐다 (계획이 없으면 재조정할 것도 없다) */}
        {planned && (
        <div className="mt-5">
          <button onClick={() => setOpen(true)} className={hasOverdue ? btnPrimary : btnSecondary}>
            일정 재조정하기
          </button>
          <p className={`mt-2 text-center text-xs leading-relaxed ${hasOverdue ? "text-milgam-700" : "text-ink-mute"}`}>
            {hasOverdue ? (
              <>강의가 밀렸어요. 이 버튼을 눌러 남은 일정을 다시 맞추세요.</>
            ) : (
              <>
                지금은 계획대로 잘 가고 있어서 누르지 않아도 돼요.
                <br />
                강의가 밀리면 이 버튼이 <b className="font-semibold text-milgam-600">주황색</b>으로 바뀌어요.
                <br />
                <a href="/dashboard?demo=overdue" className="mt-1 inline-block font-semibold text-milgam-700 underline underline-offset-4">
                  밀렸을 때 화면 미리 보기 →
                </a>
              </>
            )}
          </p>
        </div>
        )}
      </Card>

      {/* 계획 없음 */}
      {!planned && (
        <Card>
          <SectionTitle hint="완강 시뮬레이션에서 계획을 만들면 오늘 들을 강의가 여기에 나타나요.">아직 확정된 수강 계획이 없어요</SectionTitle>
          <LinkButton href="/simulate">계획 만들기</LinkButton>
        </Card>
      )}

      {/* 오늘 */}
      {planned && (
        <Card tint>
          <div className={todays.length > 0 ? "mb-3" : ""}>
            <div>
              <h2 className="text-[17px] font-bold">{todayTitle}</h2>
              <p className="mt-1 text-[13px] text-ink-soft">{todayDesc}</p>
              {todayNote && <p className="mt-1 text-xs text-ink-mute">{todayNote}</p>}
            </div>
          </div>
          {todays.length > 0 && <LectureList lectures={todays} speed={speed} tinted />}
          {todays.length > 0 && speedNote(todays, speed) && <p className="mt-2 text-xs text-ink-mute">{speedNote(todays, speed)}</p>}
        </Card>
      )}

      {/* 날짜별 계획 */}
      {upcoming.length > 0 && (
        <Card>
          <SectionTitle hint={speedNote(upcoming.flatMap(([, ls]) => ls), speed)}>날짜별 계획</SectionTitle>
          <ul className="space-y-5">
            {(showAllDays ? upcoming : upcoming.slice(0, 7)).map(([date, ls]) => (
              <li key={date}>
                <p className="mb-1 text-sm font-semibold">
                  {formatDate(date)}{" "}
                  <span className="font-normal text-ink-mute">
                    강의 {ls.length}개 · {formatMinutes(ls.reduce((s, l) => s + l.durationMinutes, 0) / speed)}
                    {reviewNote}
                  </span>
                </p>
                <LectureList lectures={ls} speed={speed} />
              </li>
            ))}
          </ul>
          {upcoming.length > 7 && (
            <button onClick={() => setShowAllDays((v) => !v)} className={`${btnTint} mt-4`}>
              {showAllDays ? "접기" : `전체 ${upcoming.length}일 보기`}
            </button>
          )}
        </Card>
      )}

      {/* 계획에 배정되지 않은 강의 */}
      {!planned && unplanned.length > 0 && (
        <Card>
          <SectionTitle hint="계획을 확정하면 날짜가 배정돼요.">남은 강의</SectionTitle>
          <LectureList lectures={unplanned.slice(0, 30)} speed={speed} />
          {unplanned.length > 30 && <p className="mt-2 text-xs text-ink-mute">외 {unplanned.length - 30}강</p>}
        </Card>
      )}

      <div className="mt-2">
        <LinkButton href="/simulate" variant="secondary">
          조건 바꾸기
        </LinkButton>
      </div>
      <div className="mt-8">
        <CompletedHistory history={state.history} />
      </div>
      <ResetLink />

      {open && <RescheduleDialog state={state} today={today} demo={demo} onClose={() => setOpen(false)} />}
    </div>
  );
}

function ResetLink() {
  return (
    <div className="mt-6 text-center">
      <button
        onClick={() => {
          if (window.confirm("지금 강의와 계획이 삭제돼요. 완강한 강의 기록은 남아요. 처음부터 다시 시작할까요?")) resetState();
        }}
        className="text-[13px] text-ink-mute underline underline-offset-4"
      >
        처음부터 다시 시작
      </button>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-ink-mute">{label}</dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  );
}

function LectureList({
  lectures,
  showLate,
  today,
  speed = 1,
  tinted = false,
  plain = false,
}: {
  lectures: Lecture[];
  showLate?: boolean;
  today?: string;
  speed?: number;
  tinted?: boolean;
  plain?: boolean; // 완강한 강의 기록처럼 취소선 없이 보여 줄 때
}) {
  return (
    <ul>
      {lectures.map((l) => (
        <li key={l.id}>
          <button
            role="checkbox"
            aria-checked={l.isCompleted}
            onClick={() => toggleLecture(l.id)}
            className={`flex min-h-12 w-full items-center gap-3 rounded-xl py-1 text-left ${tinted ? "hover:bg-white/70" : "hover:bg-bg"}`}
          >
            <Slice done={l.isCompleted} size={26} />
            <span className={`min-w-0 flex-1 truncate text-[15px] ${l.isCompleted && !plain ? "text-ink-mute line-through" : ""}`}>{l.title}</span>
            {showLate && l.plannedDate && today && (
              <span className="shrink-0 text-xs font-medium text-amber-700">{diffDays(l.plannedDate, today)}일 밀림</span>
            )}
            <span className="shrink-0 text-xs text-ink-mute">{formatMinutes(l.durationMinutes / speed)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

const OPTIONS: { key: RescheduleOption; title: string; desc: string }[] = [
  { key: "keepDeadline", title: "목표일 유지", desc: "남은 강의를 목표일까지 균등하게 다시 나눠요." },
  { key: "keepPace", title: "하루 학습량 유지", desc: "지금 하루 학습량 그대로, 완강일을 뒤로 미뤄요." },
  { key: "batch", title: "밀린 강의 몰아서 듣기", desc: "밀린 강의만 정한 날짜에 모으고 나머지는 그대로 둬요." },
];

function RescheduleDialog({
  state,
  today,
  demo = false,
  onClose,
}: {
  state: AppState;
  today: string;
  demo?: boolean;
  onClose: () => void;
}) {
  const course = state.course!;
  const hasOverdue = overdueLectures(course, today).length > 0;
  const target = chosenTarget(state.conditions);
  const [option, setOption] = useState<RescheduleOption>("keepPace");
  const [batchDate, setBatchDate] = useState(() => nextWeekend(today));

  const before = currentEndDate(course);
  const result = useMemo(
    () => reschedule(course, state.conditions, option, today, batchDate),
    [course, state.conditions, option, today, batchDate],
  );

  const apply = () => {
    if (!result.ok || demo) return;
    updateState((s) => ({
      ...s,
      course: applyAssignments(s.course!, result.assign),
      plan: { confirmedAt: new Date().toISOString(), expectedEndDate: result.endDate },
    }));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 bg-black/40" onClick={onClose}>
      <div className="mx-auto flex h-full max-w-[430px] items-end">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="resched-title"
          className="max-h-[90vh] w-full overflow-y-auto rounded-t-3xl bg-white p-6"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 id="resched-title" className="text-xl font-bold">
            일정 재조정
          </h2>
          <p className="mt-1 text-[13px] text-ink-soft">밀린 만큼 남은 일정을 다시 맞춰요. 적용 전에 결과를 미리 볼 수 있어요.</p>

          <div role="radiogroup" aria-label="재조정 방식" className="mt-5 space-y-2">
            {OPTIONS.map((o) => {
              const noTarget = o.key === "keepDeadline" && !target;
              const disabled = (o.key === "batch" && !hasOverdue) || noTarget;
              return (
                <button
                  key={o.key}
                  role="radio"
                  aria-checked={option === o.key}
                  disabled={disabled}
                  onClick={() => setOption(o.key)}
                  className={`w-full rounded-2xl p-4 text-left transition-colors disabled:opacity-40 ${option === o.key ? "bg-milgam-50 ring-2 ring-milgam-400" : "bg-bg"}`}
                >
                  <span className="block text-[15px] font-semibold">{o.title}</span>
                  <span className="mt-0.5 block text-xs text-ink-soft">{noTarget ? "끝낼 날짜를 정한 계획에서만 쓸 수 있어요." : disabled ? "밀린 강의가 있을 때 사용할 수 있어요." : o.desc}</span>
                </button>
              );
            })}
          </div>

          {option === "batch" && (
            <div className="mt-4">
              <label className="mb-2 block text-[13px] font-medium text-ink-soft" htmlFor="batch-date">
                몰아서 들을 날짜
              </label>
              <input id="batch-date" type="date" min={today} className={inputCls} value={batchDate} onChange={(e) => e.target.value && setBatchDate(e.target.value)} />
            </div>
          )}

          <div className="mt-5 rounded-2xl bg-bg p-4 text-sm" aria-live="polite">
            {result.ok ? (
              <dl className="space-y-2">
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-soft">완강 예정일</dt>
                  <dd>
                    {before ? formatDate(before) : "미정"} → <b className="text-milgam-600">{formatDate(result.endDate)}</b>
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-ink-soft">오늘 들을 강의</dt>
                  <dd>{result.todayCount}강</dd>
                </div>
                {before && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">지금 계획과 비교</dt>
                    <dd>{shiftText(diffDays(before, result.endDate))}</dd>
                  </div>
                )}
                {target && (
                  <div className="flex justify-between gap-3">
                    <dt className="text-ink-soft">목표일 {formatDate(target)}</dt>
                    <dd>{targetText(diffDays(result.endDate, target))}</dd>
                  </div>
                )}
              </dl>
            ) : (
              <p className="text-amber-800">{result.reason}</p>
            )}
          </div>

          <div className="mt-5 grid grid-cols-[1fr_2fr] gap-2">
            <button onClick={onClose} className="h-14 rounded-2xl bg-bg text-base font-semibold text-ink-soft">
              취소
            </button>
            <button onClick={apply} disabled={!result.ok || demo} className={btnPrimary}>
              {demo ? "예시 화면에서는 적용 안 돼요" : "이대로 적용"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

const shiftText = (d: number) => (d === 0 ? "변화 없음" : d > 0 ? `${d}일 늦어져요` : `${-d}일 빨라져요`);
// d = 목표일 - 완강 예정일. 양수면 목표일보다 일찍 끝난다
const targetText = (d: number) => (d === 0 ? "목표일에 끝나요" : d > 0 ? `${d}일 일찍 끝나요` : `${-d}일 넘겨요`);
