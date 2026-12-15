import { Card, SectionTitle } from "@/components/ui";
import { formatDate, formatMinutes } from "@/lib/date";
import type { CompletedCourse } from "@/lib/types";

/** 완강한 강의 기록. 강의마다 눌러서 펼치면 들은 강의 목록이 나온다 (읽기 전용) */
export function CompletedHistory({ history, title = "완강한 강의" }: { history: CompletedCourse[]; title?: string }) {
  if (history.length === 0) return null;
  const sorted = [...history].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  return (
    <Card>
      <SectionTitle hint={`지금까지 ${history.length}개를 완강했어요`}>{title}</SectionTitle>
      <ul>
        {sorted.map((h) => {
          const minutes = h.lectures.reduce((s, l) => s + l.durationMinutes, 0);
          return (
            <li key={h.id} className="border-t border-line first:border-t-0">
              <details className="group">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-3 [&::-webkit-details-marker]:hidden">
                  <span className="min-w-0">
                    <span className="block truncate text-[15px] font-semibold">{h.title}</span>
                    <span className="mt-0.5 block text-xs text-ink-mute">
                      {formatDate(h.completedAt)} 완강 · 강의 {h.lectures.length}개 · {formatMinutes(minutes)}
                    </span>
                  </span>
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className="shrink-0 text-ink-mute transition-transform group-open:rotate-180"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <ul className="mb-3 rounded-2xl bg-bg px-4 py-1">
                  {[...h.lectures]
                    .sort((a, b) => a.order - b.order)
                    .map((l) => (
                      <li key={l.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <span className="truncate">{l.title}</span>
                        <span className="shrink-0 text-ink-mute">{formatMinutes(l.durationMinutes)}</span>
                      </li>
                    ))}
                </ul>
              </details>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
