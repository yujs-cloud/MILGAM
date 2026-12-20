"use client";

import { useState } from "react";

type Answer = "helpful" | "different";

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

const linkCls =
  "underline underline-offset-4 decoration-ink-mute text-ink-soft hover:text-ink transition-colors";

/**
 * 결과 아래에 붙이는 한 줄 질문. "이 결과, 도움이 됐나요?"
 * 결과(resultKey)가 바뀌면 다시 물어본다.
 */
export function FeedbackPrompt({
  where,
  resultKey,
  onDifferent,
}: {
  where: string; // 어느 화면의 결과인지. 예: "simulate"
  resultKey: string; // 지금 보이는 결과를 나타내는 문자열
  onDifferent?: () => void; // "저는 다르게 할래요"를 눌렀을 때 할 일 (예: 조건 바꾸기 열기)
}) {
  const [done, setDone] = useState<{ key: string; answer: Answer } | null>(null);
  const answer = done && done.key === resultKey ? done.answer : null;

  const pick = (a: Answer) => {
    saveAnswer(where, a, resultKey);
    setDone({ key: resultKey, answer: a });
    if (a === "different") onDifferent?.();
  };

  return (
    <div className="mb-4 px-1 text-center text-sm" aria-live="polite">
      {answer === null ? (
        <p className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-ink-soft">
          <span>이 결과, 도움이 됐나요?</span>
          <button type="button" onClick={() => pick("helpful")} className={linkCls}>
            도움됐어요
          </button>
          <button type="button" onClick={() => pick("different")} className={linkCls}>
            저는 다르게 할래요
          </button>
        </p>
      ) : (
        <p className="text-ink-soft">
          {answer === "helpful"
            ? "도움이 됐다니 다행이에요."
            : "알겠어요. '조건 바꾸기'에서 고치면 결과도 바로 바뀌어요."}
        </p>
      )}
    </div>
  );
}
