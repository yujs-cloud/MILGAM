"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ResultCard } from "@/components/ResultCard";
import { addDays, formatDate, formatMinutes, todayISO } from "@/lib/date";
import { ensureTargetDate } from "@/lib/goal";
import { planByDeadline, requiredPerDay } from "@/lib/plan";
import { defaultState, useAppState } from "@/lib/store";
import type { Lecture } from "@/lib/types";

// 예시 카드: 실제 계산식(plan.ts)으로 만든다. 42강 × 30분, 오늘부터 21일 뒤까지 매일 공부
const EXAMPLE = { title: "TOEIC", count: 42, minutes: 30, days: 21 };

function buildExample() {
  const start = todayISO();
  const target = addDays(start, EXAMPLE.days - 1);
  const lectures: Lecture[] = Array.from({ length: EXAMPLE.count }, (_, i) => ({
    id: `ex${i}`,
    order: i,
    title: `${i + 1}강`,
    durationMinutes: EXAMPLE.minutes,
    isCompleted: false,
  }));
  const c = defaultState.conditions;
  const need = requiredPerDay(lectures, c, start, target);
  const plan = planByDeadline(lectures, c, start, target);
  if (!need || !plan) return null;
  return {
    perDay: Math.round(need.lecturesPerDay * 10) / 10,
    minutesPerDay: Math.round(need.minutesPerDay),
    endDate: formatDate(target),
    dayCount: plan.days.length,
  };
}

function Chevron({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
      <path d="m9 6 6 6-6 6" />
    </svg>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { state, ready } = useAppState();
  // 날짜는 서버/클라이언트 시간대가 다를 수 있어 마운트 후에 계산한다
  const [ex, setEx] = useState<ReturnType<typeof buildExample>>(null);
  useEffect(() => {
    setEx(buildExample());
  }, []);

  const start = () => {
    // 계획 기준과 목표일은 시뮬레이션 화면에서 바꾼다. 여기서는 기본 목표일만 채워 둔다
    ensureTargetDate();
    router.push("/register");
  };

  return (
    <div className="-mb-4 flex min-h-[calc(100svh-136px-var(--badge-gap))] flex-col">
      <div className="pt-6">
        <h1 className="text-[34px] font-bold leading-[1.4] tracking-tight">
          인강 완강일,
          <br />
          밀감이 계산해 드려요
        </h1>
        <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
          강의 목록만 넣으면 1분 만에 계획이 나와요
        </p>
      </div>

      <section aria-label="결과 예시" className="mt-12">
        <ResultCard
          flag="예시 결과"
          name={EXAMPLE.title}
          count={`${EXAMPLE.count}강`}
          lead={`하루 ${ex?.perDay ?? 2}강씩 들으면`}
          hero={ex?.endDate ?? "0월 0일 (월)"}
          heroTail="완강"
          sub={`${ex?.dayCount ?? 21}일 걸려요 · 하루 약 ${formatMinutes(ex?.minutesPerDay ?? 60)}`}
          note="밀리면 남은 날짜에 맞춰 다시 짜 줘요"
          pending={!ex}
        />      </section>
      <div className="mt-auto pt-6">
        <button
          onClick={start}
          className="group flex w-full items-center justify-between gap-3 rounded-3xl bg-milgam-600 px-6 py-6 text-left text-white shadow-[0_8px_18px_-6px_rgba(245,90,0,0.6)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_24px_-8px_rgba(245,90,0,0.7)] active:translate-y-0 active:scale-[0.98] active:shadow-sm"
        >
          <span className="text-lg font-bold">내 강의 등록하고 시작하기</span>
          <Chevron className="transition-transform group-hover:translate-x-0.5" />
        </button>

        {ready && state.course && (
          <Link
            href="/dashboard"
            className="group/link mt-1 flex items-center justify-center rounded-2xl px-5 py-3 text-[13px] text-ink-soft transition-colors hover:text-ink"
          >
            <span className="underline-offset-4 group-hover/link:underline">「{state.course.title}」 진도 이어서 관리하기</span>
          </Link>
        )}
      </div>
    </div>
  );
}

