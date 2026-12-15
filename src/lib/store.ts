import { useMemo, useSyncExternalStore } from "react";
import { todayISO } from "./date";
import type { AppState } from "./types";

const KEY = "milgam:v1";
const listeners = new Set<() => void>();

export const defaultState: AppState = {
  course: null,
  conditions: {
    mode: "deadline",
    dailyAmount: { unit: "lectures", value: 2 },
    studyDays: [0, 1, 2, 3, 4, 5, 6],
    playbackSpeed: 1,
    reviewMinutes: 0,
  },
  plan: null,
  history: [],
};

function emit() {
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function getRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// 서버 렌더링 시에는 undefined → 클라이언트에서 읽기 전(ready=false)
function getServerRaw(): string | null | undefined {
  return undefined;
}

function parse(raw: string | null): AppState {
  if (!raw) return defaultState;
  try {
    const p = JSON.parse(raw) as Partial<AppState>;
    return {
      course: p.course ?? null,
      plan: p.plan ?? null,
      history: Array.isArray(p.history) ? p.history : [],
      conditions: { ...defaultState.conditions, ...(p.conditions ?? {}) },
    };
  } catch {
    return defaultState;
  }
}

export function readState(): AppState {
  return parse(getRaw());
}

export function writeState(next: AppState) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 저장 공간이 없거나 차단된 경우: 무시 (메모리 상태만 유지되지 않음)
  }
  emit();
}

export function updateState(fn: (s: AppState) => AppState) {
  writeState(fn(readState()));
}

/** 지금 강의와 계획을 지운다. 완강한 강의 기록은 남긴다 */
export function resetState() {
  const history = readState().history;
  if (history.length === 0) {
    try {
      window.localStorage.removeItem(KEY);
    } catch {
      // ignore
    }
    emit();
    return;
  }
  writeState({ ...defaultState, history });
}

/**
 * 새 강의를 시작할 준비를 한다.
 * 지금 강의를 전부 들었으면 완강 기록(history)에 옮기고 비운다. 아직 안 끝났으면 그대로 둔다.
 */
export function startNewCourse() {
  updateState((s) => {
    const course = s.course;
    const finished = !!course && course.lectures.length > 0 && course.lectures.every((l) => l.isCompleted);
    if (!course || !finished) return s;
    return {
      ...s,
      history: [
        ...s.history,
        {
          id: Math.random().toString(36).slice(2, 10),
          title: course.title,
          lectures: course.lectures,
          completedAt: course.completedAt ?? todayISO(),
        },
      ],
      course: null,
      plan: null,
      conditions: { ...s.conditions, targetDate: undefined }, // 지난 강의의 목표일이 새 강의에 남지 않게
    };
  });
}

export function useAppState() {
  const raw = useSyncExternalStore<string | null | undefined>(
    subscribe,
    getRaw,
    getServerRaw,
  );
  const state = useMemo(
    () => (raw === undefined ? defaultState : parse(raw)),
    [raw],
  );
  return { state, ready: raw !== undefined };
}
