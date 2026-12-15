/**
 * 결과 카드. 첫 화면의 예시와 완강 시뮬레이션이 같은 모양을 쓴다.
 * 문장처럼 위에서 아래로 읽힌다: "(조건)이면" → 결과(가장 크게) → 보충 설명
 */
export function ResultCard({
  name,
  count,
  lead,
  hero,
  heroTail,
  sub,
  extra,
  flag,
  pending = false,
  note,
}: {
  name?: string; // 강의 이름
  count?: string; // 강의 수. 예: "42강"
  lead: string; // 결과를 만든 조건. 예: "하루 2강씩 들으면"
  hero: string; // 가장 큰 결과. 예: "1월 4일 (월)"
  heroTail?: string; // 결과 뒤에 검은 글씨로 붙는 말. 예: "완강"
  sub?: string;
  extra?: string;
  flag?: string; // 예시 카드에만 붙이는 접힌 깃발
  pending?: boolean; // 값이 준비되기 전에는 숫자를 숨긴다
  note?: string;
}) {
  return (
    <div className={`relative mb-4 rounded-3xl border border-milgam-200 bg-milgam-50 p-5 ${flag ? "rounded-tl-none pt-7" : ""}`}>
      {flag && (
        <div className="absolute -left-2 -top-3">
          <span className="block bg-milgam-200 px-4 py-1.5 text-xs font-bold text-ink">{flag}</span>
          <span
            aria-hidden="true"
            className="absolute left-0 top-full h-2 w-2 bg-milgam-400"
            style={{ clipPath: "polygon(0 0, 100% 0, 100% 100%)" }}
          />
        </div>
      )}

      {(name || count) && (
        <p className="mb-3 text-[13px] font-semibold text-milgam-700">
          {name}
          {name && count && <span className="mx-1.5 text-milgam-300">·</span>}
          {count}
        </p>
      )}

      <div className={`transition-opacity ${pending ? "opacity-0" : "opacity-100"}`}>
        <p className="text-sm text-ink-soft">{lead}</p>
        <p className="mt-1 text-[28px] font-bold leading-tight tracking-tight">
          <span className="text-milgam-600">{hero}</span>
          {heroTail && <span> {heroTail}</span>}
        </p>
        {sub && <p className="mt-2 text-sm text-ink-soft">{sub}</p>}
        {extra && <p className="mt-1 text-[13px] text-ink-mute">{extra}</p>}
      </div>

      {note && <p className="mt-4 border-t border-milgam-200 pt-3 text-[13px] text-ink-soft">{note}</p>}
    </div>
  );
}
