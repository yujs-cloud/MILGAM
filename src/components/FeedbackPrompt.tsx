"use client";

import { useEffect } from "react";

type Answer = "helpful" | "unhelpful";

const LOG_KEY = "milgam:feedback:v1";

/** 답변을 이 기기에만 남긴다. (서버·DB로 보내지 않는다) */
function saveAnswer(where: string, answer: Answer, context: string) {
  try {
    const prev = JSON.parse(window.localStorage.getItem(LOG_KEY) ?? "[]");
    const list = Array.isArray(prev) ? prev : [];
    list.push({ at: new Date().toISOString(), where, answer, context });
    window.localStorage.setItem(LOG_KEY, JSON.stringify(list.slice(-100)));
  } catch {
    // 저장이 막혀 있어도 화면 동작에는 영향 없음
  }
}

/**
 * 계획을 확정한 직후처럼 큰 일을 끝냈을 때 한 번 띄우는 질문 창.
 * 어떤 버튼을 눌러도(또는 "다음에 할게요") onClose가 불리고, 호출한 쪽이 다음 화면으로 보낸다.
 */
export function FeedbackModal({
  where,
  resultKey,
  title = "계획이 확정됐어요",
  onClose,
}: {
  where: string; // 어느 화면에서 물었는지. 예: "simulate"
  resultKey: string; // 어떤 결과에 대한 답인지 알려 주는 문자열
  title?: string;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const pick = (a: Answer) => {
    saveAnswer(where, a, resultKey);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-30 bg-black/40">
      <div className="mx-auto flex h-full max-w-[430px] items-end">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-title"
          className="w-full rounded-t-xl bg-white p-6 pb-[calc(1.5rem+var(--badge-gap))]"
        >
          <h2 id="feedback-title" className="text-xl font-bold">
            {title}
          </h2>
          <p className="mt-1 text-[15px] text-ink-soft">방금 만든 계획이 도움이 됐나요?</p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => pick("helpful")}
              className="flex h-14 items-center justify-center rounded-lg bg-milgam-600 text-base font-semibold text-white transition-all hover:bg-milgam-700 active:scale-[0.98]"
            >
              도움됐어요
            </button>
            <button
              type="button"
              onClick={() => pick("unhelpful")}
              className="flex h-14 items-center justify-center rounded-lg border border-milgam-300 bg-white text-base font-semibold text-milgam-700 transition-colors hover:bg-milgam-50"
            >
              아쉬워요
            </button>
          </div>
          <button type="button" onClick={onClose} className="mt-3 h-11 w-full text-sm text-ink-soft underline underline-offset-4 hover:text-ink">
            다음에 할게요
          </button>
        </div>
      </div>
    </div>
  );
}
