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
import { Slice } from "@/components/Orange";
import { formatMinutes } from "@/lib/date";
import { updateState, useAppState } from "@/lib/store";
import type { AppState } from "@/lib/types";

type Row = { id: string; title: string; minutes: number; done: boolean };

const newId = () => Math.random().toString(36).slice(2, 10);

export default function RegisterPage() {
  const { state, ready } = useAppState();
  if (!ready) return <Loading />;
  return <RegisterForm state={state} />;
}

function RegisterForm({ state }: { state: AppState }) {
  const router = useRouter();

  const [title, setTitle] = useState(state.course?.title ?? "");
  const [rows, setRows] = useState<Row[]>(
    () =>
      state.course?.lectures.map((l) => ({
        id: l.id,
        title: l.title,
        minutes: l.durationMinutes,
        done: l.isCompleted,
      })) ?? [],
  );
  const [bulkCount, setBulkCount] = useState(20);
  const [bulkMinutes, setBulkMinutes] = useState(30);
  const [error, setError] = useState("");

  const doneCount = rows.filter((r) => r.done).length;
  const totalMin = rows.reduce((s, r) => s + (r.minutes || 0), 0);

  const bulkCreate = () => {
    if (!(bulkCount >= 1) || !(bulkMinutes >= 1)) return;
    if (rows.length > 0 && !window.confirm("입력한 강의 목록이 새로 만든 목록으로 바뀌어요. 계속할까요?")) return;
    const n = Math.min(Math.floor(bulkCount), 500);
    setRows(
      Array.from({ length: n }, (_, i) => ({
        id: newId(),
        title: `${i + 1}강`,
        minutes: Math.round(bulkMinutes),
        done: false,
      })),
    );
    setError("");
  };

  const setProgressUpTo = (n: number) => {
    const k = Math.max(0, Math.min(rows.length, Math.floor(n) || 0));
    setRows((rs) => rs.map((r, i) => ({ ...r, done: i < k })));
  };

  const patch = (id: string, p: Partial<Row>) =>
    setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));

  const save = () => {
    if (rows.length === 0) return setError("강의를 1개 이상 등록해 주세요.");
    if (rows.some((r) => !(r.minutes > 0)))
      return setError("모든 강의의 시간(분)을 1분 이상으로 입력해 주세요.");
    updateState((s) => ({
      ...s,
      plan: null, // 강의가 바뀌면 기존 계획은 무효 → 시뮬레이션에서 다시 확정
      course: {
        title: title.trim() || "내 강의",
        source: "manual",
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

  return (
    <div>
      <PageTitle sub="강의 정보를 입력하고, 지금까지 들은 곳까지 설정해 주세요.">강의 등록</PageTitle>

      <div role="tablist" aria-label="등록 방식" className="-mx-6 mb-8 flex gap-5 overflow-x-auto border-b border-line px-6 text-sm [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <span role="tab" aria-selected="true" className="-mb-px shrink-0 border-b-2 border-ink pb-3 font-bold text-ink">
          직접 입력
        </span>
        {["유튜브 재생목록", "목록 붙여넣기"].map((t) => (
          <span key={t} role="tab" aria-disabled="true" className="flex shrink-0 items-center gap-1.5 pb-3 text-ink-mute">
            {t}
            <span className="rounded-md bg-bg px-1.5 py-0.5 text-[11px] font-semibold text-ink-soft">준비 중</span>
          </span>
        ))}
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

        <div className="mt-5 rounded-2xl bg-bg p-4">
          <p className="mb-3 text-sm font-semibold">한 번에 만들까요?</p>
          <div className="flex items-end gap-2">
            <Field label="총 강의 수" className="flex-1">
              <input type="number" min={1} max={500} className={inputCls.replace("bg-bg", "bg-white")} value={bulkCount || ""} onChange={(e) => setBulkCount(Number(e.target.value))} />
            </Field>
            <Field label="강의당 분" className="flex-1">
              <input type="number" min={1} className={inputCls.replace("bg-bg", "bg-white")} value={bulkMinutes || ""} onChange={(e) => setBulkMinutes(Number(e.target.value))} />
            </Field>
            <button onClick={bulkCreate} className={`${btnTint} !h-12`}>
              만들기
            </button>
          </div>
        </div>
      </Card>

      <Card>
        <SectionTitle hint={rows.length === 0 ? "먼저 위에서 강의를 만들어 주세요." : "들은 곳까지 입력하면 아래 목록에 바로 체크돼요."}>
          어디까지 들었나요?
        </SectionTitle>
        <div className="flex items-center gap-3 text-[15px]">
          <div className="w-24">
            <input
              aria-label="들은 강의 수"
              type="number"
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

      <Card>
        <SectionTitle hint={rows.length ? `총 ${rows.length}강 · ${formatMinutes(totalMin)} · 들은 강의 ${doneCount}강` : "위에서 한 번에 만들거나, 아래 버튼으로 하나씩 추가해 주세요."}>
          이대로 등록할까요?
        </SectionTitle>

        {rows.length > 0 && (
          <>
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
                    <Slice done={r.done} />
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
          </>
        )}

        <button
          onClick={() => setRows((rs) => [...rs, { id: newId(), title: "", minutes: bulkMinutes || 30, done: false }])}
          className={`${btnTint} mt-3`}
        >
          + 강의 추가
        </button>
      </Card>

      {error && (
        <p role="alert" className="mb-3 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <BottomCTA>
        <button onClick={save} className={btnPrimary}>
          다음
        </button>
      </BottomCTA>
    </div>
  );
}
