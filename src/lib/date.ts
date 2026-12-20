const pad = (n: number) => String(n).padStart(2, "0");

export const toISO = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const parseISO = (s: string) => {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const todayISO = () => toISO(new Date());

export const addDays = (s: string, n: number) => {
  const d = parseISO(s);
  d.setDate(d.getDate() + n);
  return toISO(d);
};

export const diffDays = (from: string, to: string) =>
  Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86400000);

export const weekday = (s: string) => parseISO(s).getDay();

export const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

export const formatDate = (s: string) => {
  const d = parseISO(s);
  return `${d.getMonth() + 1}월 ${d.getDate()}일 (${WEEKDAY_LABELS[d.getDay()]})`;
};

export const formatMinutes = (m: number) => {
  const r = Math.round(m);
  const h = Math.floor(r / 60);
  const mm = r % 60;
  if (h === 0) return `${mm}분`;
  return mm === 0 ? `${h}시간` : `${h}시간 ${mm}분`;
};

/** "강의 15분 + 복습 120분 = 총 2시간 15분". 복습이 없으면 강의 시간만 */
export const formatStudyTime = (lectureMinutes: number, reviewMinutes: number) =>
  reviewMinutes > 0
    ? `${formatMinutes(lectureMinutes)} + 복습 ${reviewMinutes}분 = 총 ${formatMinutes(lectureMinutes + reviewMinutes)}`
    : formatMinutes(lectureMinutes);
