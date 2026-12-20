"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CitrusDay } from "./Orange";

const ICONS: Record<string, React.ReactNode> = {
  // 강의 등록: 플러스
  "/register": <path d="M12 5v14M5 12h14" />,
  // 완강 시뮬레이션: 달력
  "/simulate": (
    <>
      <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </>
  ),
  // 진도 관리: 체크 원
  "/dashboard": (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8.5 12.3 2.4 2.4 4.6-4.9" />
    </>
  ),
};

const TABS = [
  { href: "/register", label: "강의 등록" },
  { href: "/simulate", label: "완강 시뮬레이션" },
  { href: "/dashboard", label: "진도 관리" },
];

export function TopBar() {
  return (
    <header className="sticky top-0 z-10 bg-white/95 backdrop-blur">
      <Link href="/" className="flex h-14 items-center gap-1.5 px-6" aria-label="밀감 홈">
        <span className="-ml-[3px] -translate-y-[3px]">
          <CitrusDay done size={26} />
        </span>
        <span style={{ fontFamily: "'Paperlogy Brand', var(--font-sans)", fontWeight: 900 }} className="text-[24px] leading-none tracking-tight">
          밀감
        </span>
      </Link>
    </header>
  );
}

export function TabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="주요 메뉴"
      className="sticky bottom-[var(--badge-gap)] z-20 grid h-16 grid-cols-3 border-t border-line bg-white"
    >
      {TABS.map((t) => {
        const active = pathname === t.href;
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-1 text-[12px] ${
              active ? "font-bold text-milgam-600" : "text-ink-mute"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              width="22"
              height="22"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {ICONS[t.href]}
            </svg>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
