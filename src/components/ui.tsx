import Link from "next/link";

export function Card({
  children,
  className = "",
  tint = false,
}: {
  children: React.ReactNode;
  className?: string;
  tint?: boolean; // 연한 주황 바탕 (결과·오늘 할 일처럼 강조할 카드)
}) {
  return (
    <section
      className={`mb-4 rounded-3xl border p-5 ${tint ? "border-milgam-200 bg-milgam-50" : "border-line bg-white"} ${className}`}
    >
      {children}
    </section>
  );
}

export function PageTitle({
  children,
  sub,
}: {
  children: React.ReactNode;
  sub?: string;
}) {
  return (
    <div className="pb-7 pt-4">
      <h1 className="text-[26px] font-bold leading-tight tracking-tight">{children}</h1>
      {sub && <p className="mt-2 text-[15px] leading-relaxed text-ink-soft">{sub}</p>}
    </div>
  );
}

export function SectionTitle({
  children,
  hint,
}: {
  children: React.ReactNode;
  hint?: string;
}) {
  return (
    <div className="mb-4">
      <h2 className="text-[17px] font-bold">{children}</h2>
      {hint && <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{hint}</p>}
    </div>
  );
}

// 버튼 (서로 충돌하는 클래스를 한 문자열에 섞지 않는다)
const BTN_BASE =
  "flex items-center justify-center font-semibold transition-all disabled:cursor-not-allowed";
/** 화면 하단의 큰 주요 버튼 */
export const btnPrimary = `${BTN_BASE} h-14 w-full rounded-2xl bg-milgam-600 text-base text-white shadow-[0_8px_18px_-6px_rgba(245,90,0,0.6)] enabled:hover:-translate-y-0.5 enabled:hover:shadow-[0_12px_24px_-8px_rgba(245,90,0,0.7)] enabled:active:translate-y-0 enabled:active:scale-[0.98] disabled:shadow-none disabled:bg-line disabled:text-ink-mute`;
/** 보조 버튼 (흰 바탕) */
export const btnSecondary = `${BTN_BASE} h-12 w-full rounded-2xl bg-bg text-[15px] text-ink hover:bg-line disabled:opacity-40`;
/** 작은 강조 버튼 */
export const btnTint = `${BTN_BASE} h-11 shrink-0 rounded-xl bg-milgam-50 px-4 text-sm text-milgam-700 hover:bg-milgam-100 disabled:opacity-40`;

export function LinkButton({
  href,
  children,
  variant = "primary",
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "secondary";
}) {
  return (
    <Link href={href} className={variant === "primary" ? btnPrimary : btnSecondary}>
      {children}
    </Link>
  );
}

/** 화면 하단에 붙는 CTA 영역 (탭바 바로 위) */
export function BottomCTA({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-[calc(4rem+var(--badge-gap))] z-10 -mx-6 bg-gradient-to-t from-white from-70% to-transparent px-6 pb-3 pt-6">
      {children}
    </div>
  );
}

const INPUT_BASE =
  "rounded-xl bg-bg text-[15px] text-ink placeholder:text-ink-mute transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-milgam-400 focus-visible:outline-none";
export const inputCls = `${INPUT_BASE} h-12 w-full px-4`;
export const inputSm = `${INPUT_BASE} h-11 w-full px-3`;
/** 폭을 직접 지정하는 입력칸용 (w-full과 섞어 쓰면 충돌하므로 폭 클래스 없음) */
/** 화살표가 칸 안쪽에 오도록 직접 그린 선택 상자 (className은 바깥 칸에 적용) */
export function Select({
  className = "",
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className={`relative ${className}`}>
      <select {...props} className={`${INPUT_BASE} h-12 w-full appearance-none pl-4 pr-11`}>
        {children}
      </select>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        width="18"
        height="18"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-ink-mute"
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    </div>
  );
}
export const inputAuto = `${INPUT_BASE} h-12 px-4`;

export function Field({
  label,
  children,
  hint,
  className = "",
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-[13px] font-medium text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-ink-mute">{hint}</span>}
    </label>
  );
}

export function Loading() {
  return <p className="py-24 text-center text-sm text-ink-mute">불러오는 중…</p>;
}

export function EmptyCourse() {
  return (
    <div className="pt-6">
      <PageTitle sub="강의를 등록하면 완강 계획을 만들 수 있어요.">아직 등록된 강의가 없어요</PageTitle>
      <LinkButton href="/register">강의 등록하기</LinkButton>
    </div>
  );
}
