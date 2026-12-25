export type Mode = "deadline" | "daily";
export type Unit = "lectures" | "minutes";

export type Lecture = {
  id: string;
  order: number;
  title: string;
  durationMinutes: number;
  isCompleted: boolean;
  plannedDate?: string; // YYYY-MM-DD
};

export type Course = {
  title: string;
  source: "youtube" | "paste" | "manual";
  lectures: Lecture[];
  completedAt?: string; // 마지막 강의를 체크한 날 (YYYY-MM-DD)
};

/** 완강하고 보관해 둔 강의 */
export type CompletedCourse = {
  id: string;
  title: string;
  lectures: Lecture[];
  completedAt: string; // YYYY-MM-DD
};

export type Conditions = {
  mode: Mode; // 계획 기준: 목표일 or 하루 학습량
  targetDate?: string;
  dailyAmount: { unit: Unit; value: number };
  /** 요일별로 분량을 다르게 정했을 때 (0~6 → 그 요일 분량, dailyAmount와 같은 단위). 없으면 모든 요일이 dailyAmount.value. 0이면 그 요일은 쉰다 */
  weekdayAmounts?: Record<number, number>;
  studyDays: number[]; // 0(일)~6(토)
  playbackSpeed: number;
  reviewMinutes: number; // 하루 복습 시간(분)
};

export type Plan = {
  confirmedAt: string;
  expectedEndDate: string;
};

export type AppState = {
  course: Course | null;
  conditions: Conditions;
  plan: Plan | null;
  history: CompletedCourse[]; // 완강한 강의 기록 (새 강의를 등록해도 남는다)
};
