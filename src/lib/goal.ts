import { addDays, todayISO } from "@/lib/date";
import { updateState } from "@/lib/store";

/** 목표일이 아직 없으면 30일 뒤로 채워 둔다. 계획 기준(목표일/하루 분량)은 시뮬레이션 화면에서 바꾼다 */
export function ensureTargetDate() {
  updateState((s) => ({
    ...s,
    conditions: {
      ...s.conditions,
      targetDate: s.conditions.targetDate ?? addDays(todayISO(), 30),
    },
  }));
}
