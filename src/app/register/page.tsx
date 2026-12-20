"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BottomCTA,
  Card,
  Field,
  Loading,
  PageTitle,
  SectionTitle,
  btnPrimary,
  btnTint,
  inputCls,
  inputSm,
} from "@/components/ui";
import { Check } from "@/components/Orange";
import { formatMinutes } from "@/lib/date";
import { parseLectureList } from "@/lib/paste";
import { updateState, useAppState } from "@/lib/store";
import type { AppState } from "@/lib/types";

type Row = { id: string; title: string; minutes: number; done: boolean };
type Method = "quick" | "paste";

const newId = () => Math.random().toString(36).slice(2, 10);
const DEFAULT_COUNT = 20;
const DEFAULT_MINUTES = 30;
const MAX_COUNT = 500;
const MINUTE_CHOICES = [10, 15, 20, 30, 40, 50, 60]; // 자주 쓰는 강의 길이. 직접 입력도 가능

const makeRow = (i: number, minutes: number): Row => ({ id: newId(), title: `${i + 1}강`, minutes, done: false });

export default function RegisterPage() {
  const { state, ready } = useAppState();
  if (!ready) return <Loading />;
  return <RegisterForm state={state} />;
}

function RegisterForm({ state }: { state: AppState }) {
  const router = useRouter();

  const [title, setTitle] = useState(state.course?.title ?? "");
  // 처음 등록하는 사람도 기본값(20강 × 30분)이 채워진 채로 시작한다. 숫자만 고치면 끝난다
  const [rows, setRows] = useState<Row[]>(() =>
    state.course
      ? state.course.lectures.map((l) => ({ id: l.id, title: l.title, minutes: l.durationMinutes, done: l.isCompleted }))
      : Array.from({ length: DEFAULT_COUNT }, (_, i) => makeRow(i, DEFAULT_MINUTES)),
  );
  const [avg, setAvg] = useState(() => {
    const ls = state.course?.lectures ?? [];
    return ls.length ? Math.round(ls.reduce((s, l) => s + l.durationMinutes, 0) / ls.length) : DEFAULT_MINUTES;
  });
  const [method, setMethod] = useState<Method>("quick");
  const [pasteText, setPasteText] = useState("");
  const [pasted, setPasted] = useState<{ count: number; guessed: number } | null>(null);
  const [error, setError] = useState("");

  const doneCount = rows.filter((r) => r.done).length;
  const totalMin = rows.reduce((s, r) => s + (r.minutes || 0), 0);

  const setCount = (value: number) => {
    const n = Math.max(0, Math.min(MAX_COUNT, Math.floor(value) || 0));
    setRows((rs) => (n <= rs.length ? rs.slice(0, n) : [...rs, ...Array.from({ length: n - rs.length }, (_, i) => makeRow(rs.length + i, avg || DEFAULT_MINUTES))]));
    setError("");
  };

  const changeAvg = (value: number) => {
    setAvg(value);
    if (value >= 1) setRows((rs) => rs.map((r) => ({ ...r, minutes: Math.round(value) })));
    setError("");
  };

  const organize = () => {
    const result = parseLectureList(pasteText, avg || DEFAULT_MINUTES);
    if (result.lectures.length === 0) {
      setPasted(null);
      return setError("강의를 찾지 못했어요. 수강 페이지의 강의 목록을 통째로 복사해서 붙여넣어 주세요.");
    }
    const lectures = result.lectures.slice(0, MAX_COUNT);
    setRows(lectures.map((l) => ({ id: newId(), title: l.title, minutes: l.minutes, done: false })));
    setAvg(Math.round(lectures.reduce((s, l) => s + l.minutes, 0) / lectures.length));
    setPasted({ count: lectures.length, guessed: result.guessedCount });
    setError("");
  };

  const setProgressUpTo = (n: number) => {
    const k = Math.max(0, Math.min(rows.length, Math.floor(n) || 0));
    setRows((rs) => rs.map((r, i) => ({ ...r, done: i < k })));
  };

  const patch = (id: string, p: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));

  const save = () => {
    if (method === "paste" && !pasted) return setError("강의 목록을 붙여넣고 '정리하기'를 눌러 주세요.");
    if (rows.length === 0) return setError("강의를 1개 이상 등록해 주세요.");
    if (rows.some((r) => !(r.minutes > 0)))
      return setError("모든 강의의 시간(분)을 1분 이상으로 입력해 주세요.");
    updateState((s) => ({
      ...s,
      plan: null, // 강의가 바뀌면 기존 계획은 무효 → 시뮬레이션에서 다시 확정
      course: {
        title: title.trim() || "내 강의",
        source: method === "paste" ? "paste" : "manual",
        lectures: rows.map((r, i) => ({
          id: r.id,
          order: i + 1,
          title: r.title.trim() || `${i + 1}강`,
          durationMinutes: r.minutes,
          isCompleted: r.done,
        })),
      },
    }));
    router.push("/simulate");
  };

  const GRID = "grid grid-cols-[32px_1fr_68px_28px] items-center gap-2";
  const tabCls = (on: boolean) =>
    `-mb-px shrink-0 border-b-2 pb-3 ${on ? "border-ink font-bold text-ink" : "border-transparent text-ink-mute hover:text-ink-soft"}`;

  return (
    <div>
      <PageTitle sub="총 강의 수와 평균 길이만 알려 주세요. 바로 계획을 보여 드릴게요.">강의 등록</PageTitle>

      <div role="tablist" aria-label="등록 방식" className="mb-8 flex gap-5 border-b border-line text-sm">
        <button role="tab" aria-selected={method === "quick"} onClick={() => setMethod("quick")} className={tabCls(method === "quick")}>
          개수·길이로 입력
        </button>
        <button role="tab" aria-selected={method === "paste"} onClick={() => setMethod("paste")} className={tabCls(method === "paste")}>
          목록 붙여넣기
        </button>
      </div>

      <Card>
        <SectionTitle>어떤 강의를 듣나요?</SectionTitle>
        <Field label="강의 이름">
          <input
            className={inputCls}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="예) 정보처리기사 필기"
          />
        </Field>

        {method === "quick" ? (
          <div className="mt-5 flex gap-3">
            <Field label="총 강의 수" className="flex-1">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_COUNT}
                className={inputCls}
                value={rows.length || ""}
                onChange={(e) => setCount(Number(e.target.value))}
              />
            </Field>
            <Field label="강의 1개 평균 길이 (분)" className="flex-1">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                className={inputCls}
                value={avg || ""}
                onChange={(e) => changeAvg(Number(e.target.value))}
              />
            </Field>
          </div>
        ) : (
          <div className="mt-5">
            <Field label="강의 목록" hint="수강 페이지의 목록을 통째로 복사해서 붙여넣으면 강의 수와 길이를 찾아 정리해요.">
              <textarea
                className={`${inputCls} h-40 resize-none py-3 leading-relaxed`}
                value={pasteText}
                onChange={(e) => {
                  setPasteText(e.target.value);
                  setPasted(null);
                }}
                placeholder={"1강 오리엔테이션 12:30\n2강 기초 개념 (25분)\n3강 ..."}
              />
            </Field>
            <button onClick={organize} disabled={!pasteText.trim()} className={`${btnTint} mt-3 w-full`}>
              정리하기
            </button>
            {pasted && (
              <p className="mt-3 text-[13px] leading-relaxed text-ink-soft">
                {pasted.count}강을 찾았어요 · 총 {formatMinutes(totalMin)}
                {pasted.guessed > 0 && ` · ${pasted.guessed}강은 시간을 못 찾아 평균 ${avg}분으로 넣었어요`}
              </p>
            )}
          </div>
        )}
      </Card>

      <Card>
        <SectionTitle hint={rows.length === 0 ? "먼저 위에서 강의를 입력해 주세요." : undefined}>어디까지 들었나요?</SectionTitle>
        <div className="flex items-center gap-3 text-[15px]">
          <div className="w-24">
            <input
              aria-label="들은 강의 수"
              type="number"
              inputMode="numeric"
              min={0}
              max={rows.length}
              disabled={rows.length === 0}
              className={inputCls}
              value={doneCount}
              onChange={(e) => setProgressUpTo(Number(e.target.value))}
            />
          </div>
          <span>강까지 들었어요</span>
          <span className="text-ink-mute">/ {rows.length}강</span>
        </div>
      </Card>

      {rows.length > 0 && (
        <details className="group mb-4 rounded-3xl border border-line bg-white p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm [&::-webkit-details-marker]:hidden">
            <span>
              <span className="font-semibold">강의별로 확인·수정하기</span>
              <span className="ml-2 text-ink-soft">
                총 {rows.length}강 · {formatMinutes(totalMin)}
              </span>
            </span>
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-ink-mute transition-transform group-open:rotate-90">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </summary>

          <div className="mt-4">
            {/* 강의가 많을 때 하나씩 고치지 않아도 되게: 누르면 모든 강의 시간이 한 번에 바뀐다 */}
            <p className="mb-2 text-[13px] font-medium text-ink-soft">모든 강의 시간을 한 번에 맞추기</p>
            <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="모든 강의 시간 한 번에 맞추기">
              {MINUTE_CHOICES.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={rows.length > 0 && rows.every((r) => r.minutes === m)}
                  onClick={() => changeAvg(m)}
                  className="h-9 rounded-full bg-bg px-3.5 text-sm font-semibold text-ink-soft transition-colors hover:bg-line aria-pressed:bg-milgam-500 aria-pressed:text-white"
                >
                  {m}분
                </button>
              ))}
            </div>
            <datalist id="minute-options">
              {MINUTE_CHOICES.map((m) => (
                <option key={m} value={m} />
              ))}
            </datalist>
            <div className={`${GRID} pb-2 text-xs text-ink-mute`} aria-hidden="true">
              <span className="text-center">들음</span>
              <span>강의명</span>
              <span className="text-center">시간(분)</span>
              <span />
            </div>
            <ul>
              {rows.map((r, i) => (
                <li key={r.id} className={`${GRID} py-1`}>
                  <button
                    role="checkbox"
                    aria-checked={r.done}
                    aria-label={`${i + 1}번째 강의 수강 완료`}
                    onClick={() => patch(r.id, { done: !r.done })}
                    className="flex h-9 items-center justify-center rounded-lg hover:bg-bg"
                  >
                    <Check done={r.done} />
                  </button>
                  <input
                    aria-label={`${i + 1}번째 강의명`}
                    placeholder="강의명을 입력하세요"
                    className={inputSm}
                    value={r.title}
                    onChange={(e) => patch(r.id, { title: e.target.value })}
                  />
                  <input
                    aria-label={`${i + 1}번째 강의 시간(분)`}
                    type="number"
                    inputMode="numeric"
                    list="minute-options"
                    min={1}
                    placeholder="분"
                    className={`${inputSm} text-right`}
                    value={r.minutes || ""}
                    onChange={(e) => patch(r.id, { minutes: Number(e.target.value) })}
                  />
                  <button
                    aria-label={`${i + 1}번째 강의 삭제`}
                    onClick={() => setRows((rs) => rs.filter((x) => x.id !== r.id))}
                    className="flex h-9 items-center justify-center rounded-lg text-ink-mute hover:bg-bg"
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
            <button
              onClick={() => setRows((rs) => [...rs, { id: newId(), title: "", minutes: avg || DEFAULT_MINUTES, done: false }])}
              className={`${btnTint} mt-3`}
            >
              + 강의 추가
            </button>
          </div>
        </details>
      )}

      {error && (
        <p role="alert" className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <BottomCTA>
        <button onClick={save} className={btnPrimary}>
          계획 보러 가기
        </button>
      </BottomCTA>
    </div>
  );
}
