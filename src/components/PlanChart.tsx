import { addDays, parseISO } from "@/lib/date";

type Point = { x: number; y: number };

const W = 340;
const H = 200;
const PAD = { l: 34, r: 14, t: 26, b: 28 };

const md = (iso: string) => {
  const d = parseISO(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

/**
 * 남은 분량이 날짜에 따라 줄어드는 선(내 계획) 하나와,
 * 목표일 위치를 알려주는 세로 점선 하나만 보여준다.
 * 선이 점선 안에서 끝나면 목표일 안에 끝나는 계획이다.
 */
export function PlanChart({
  points,
  start,
  yLabel,
  targetDay,
}: {
  points: Point[];
  start: string;
  yLabel: string;
  targetDay?: number; // start로부터 목표일 하루의 끝까지 일수
}) {
  const last = points[points.length - 1];
  const xMax = Math.max(1, targetDay ?? 0, last.x);
  const yMax = Math.max(1, ...points.map((p) => p.y));
  const sx = (x: number) => PAD.l + (x / xMax) * (W - PAD.l - PAD.r);
  const sy = (y: number) => PAD.t + (1 - y / yMax) * (H - PAD.t - PAD.b);
  const base = sy(0);

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"} ${sx(p.x).toFixed(1)} ${sy(p.y).toFixed(1)}`).join(" ");
  const area = `${line} L ${sx(last.x).toFixed(1)} ${base} L ${sx(0)} ${base} Z`;
  const endDate = md(addDays(start, last.x - 1));

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`남은 ${yLabel} 그래프. ${endDate}에 모두 끝나요.`}>
      <text x={PAD.l - 6} y={sy(yMax) + 4} textAnchor="end" fontSize="11" fill="#8b95a1">
        {Math.round(yMax)}
      </text>
      <text x={PAD.l - 6} y={base + 4} textAnchor="end" fontSize="11" fill="#8b95a1">
        0
      </text>
      <line x1={PAD.l} x2={W - PAD.r} y1={base} y2={base} stroke="#e5e8eb" />

      <path d={area} fill="#fff4e8" />
      <path d={line} fill="none" stroke="#f97316" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={sx(last.x)} cy={sy(last.y)} r="4.5" fill="#f97316" />

      {targetDay !== undefined && (
        <g>
          <line x1={sx(targetDay)} x2={sx(targetDay)} y1={PAD.t - 4} y2={base} stroke="#8b95a1" strokeDasharray="3 4" />
          <text x={sx(targetDay)} y={PAD.t - 10} textAnchor="end" fontSize="11" fill="#6b7684">
            목표일
          </text>
        </g>
      )}

      <text x={sx(0)} y={H - 8} textAnchor="start" fontSize="11" fill="#8b95a1">
        {md(start)}
      </text>
      <text x={sx(xMax)} y={H - 8} textAnchor="end" fontSize="11" fill="#8b95a1">
        {md(addDays(start, xMax - 1))}
      </text>
    </svg>
  );
}
