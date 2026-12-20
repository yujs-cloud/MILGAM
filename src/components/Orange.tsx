/** 밀감 한 알 (심플한 로고/히어로용) */
export function OrangeFruit({ size = 96 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="56" r="38" fill="#f97316" />
      <path
        d="M30 52 A22 22 0 0 1 44 36"
        fill="none"
        stroke="#fff"
        strokeOpacity="0.45"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path d="M50 20 C50 10 60 6 70 10 C64 18 58 21 50 20 Z" fill="#65a30d" />
    </svg>
  );
}

/** 하루 학습량: 조각 수 = 오늘 강의 수, 채워진 조각 = 완료한 강의 */
export function Orange({
  total,
  done,
  size = 96,
}: {
  total: number;
  done: number;
  size?: number;
}) {
  const cx = 50;
  const cy = 50;
  const r = 44;
  const n = Math.max(1, Math.min(total, 12));
  const filled = total <= 12 ? done : Math.round((done / total) * n);
  const on = "#f97316";
  const off = "#ffe6cc";

  const wedges: React.ReactNode[] = [];
  if (total === 0) {
    wedges.push(<circle key="empty" cx={cx} cy={cy} r={r} fill="#fff4e8" />);
  } else if (n === 1) {
    wedges.push(<circle key="one" cx={cx} cy={cy} r={r} fill={filled >= 1 ? on : off} />);
  } else {
    const gap = 4;
    for (let i = 0; i < n; i++) {
      const a0 = ((-90 + (i * 360) / n + gap / 2) * Math.PI) / 180;
      const a1 = ((-90 + ((i + 1) * 360) / n - gap / 2) * Math.PI) / 180;
      const x0 = cx + r * Math.cos(a0);
      const y0 = cy + r * Math.sin(a0);
      const x1 = cx + r * Math.cos(a1);
      const y1 = cy + r * Math.sin(a1);
      wedges.push(
        <path
          key={i}
          d={`M ${cx} ${cy} L ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z`}
          fill={i < filled ? on : off}
        />,
      );
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`오늘의 밀감 한 알: ${total}개 중 ${done}개 완료`}
    >
      {wedges}
    </svg>
  );
}

/** 하루 단위 밀감 한 알: 동그라미 + 잎 하나. 공부한 날은 진하게, 아직이면 연하게 */
export function CitrusDay({ done, size = 36 }: { done: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="56" r="38" fill={done ? "#f97316" : "#fed7aa"} />
      <path d="M50 20 C50 10 60 6 70 10 C64 18 58 21 50 20 Z" fill={done ? "#65a30d" : "#d9e8b8"} />
    </svg>
  );
}
/** 강의 체크 표시. 일반적인 체크박스 모양: 안 들었으면 빈 동그라미, 들었으면 주황 동그라미 + 흰 체크 */
export function Check({ done, size = 24 }: { done: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      {done ? (
        <>
          <circle cx="12" cy="12" r="11" fill="#f97316" />
          <path d="M7 12.5 L10.5 16 L17 8.5" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <circle cx="12" cy="12" r="10" fill="#fff" stroke="#c4cad2" strokeWidth="2" />
      )}
    </svg>
  );
}

/** 밀감 바구니(전체 학습 과정): 진도율에 따라 밀감이 담긴다 */
export function Basket({ percent, size = 112 }: { percent: number; size?: number }) {
  const p = Math.max(0, Math.min(100, percent));
  const fruit = p === 0 ? 0 : Math.min(5, Math.ceil(p / 20));
  // 뒤쪽 2개, 앞쪽 3개 순서로 채운다
  const spots = [
    { cx: 60, cy: 40 },
    { cx: 38, cy: 52 },
    { cx: 82, cy: 52 },
    { cx: 49, cy: 36 },
    { cx: 71, cy: 36 },
  ];
  return (
    <svg
      width={size}
      height={size * 0.8}
      viewBox="0 0 120 96"
      role="img"
      aria-label={`밀감 바구니: 전체 진도율 ${Math.round(p)}%`}
    >
      {spots.slice(0, fruit).map((s, i) => (
        <circle key={i} cx={s.cx} cy={s.cy} r="17" fill="#f97316" />
      ))}
      <path d="M8 56 H112 A52 36 0 0 1 8 56 Z" fill="#fed7aa" />
    </svg>
  );
}


