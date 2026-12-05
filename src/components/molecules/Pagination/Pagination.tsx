import type { ReactNode } from "react";
import { Btn } from "../../atoms";

// Every page number when few; otherwise first/last plus a window around the
// current page, with ellipsis gaps.
export function pageNumbers(current: number, total: number): Array<number | "…"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i);
  const keep = new Set([0, total - 1, current - 1, current, current + 1]);
  const nums = [...keep].filter((n) => n >= 0 && n < total).sort((a, b) => a - b);
  const out: Array<number | "…"> = [];
  for (let i = 0; i < nums.length; i++) {
    if (i > 0 && nums[i] - nums[i - 1] > 1) out.push("…");
    out.push(nums[i]);
  }
  return out;
}

export function Pagination({
  page,
  pages,
  onPageChange,
  summary,
  prevLabel,
  nextLabel,
  navLabel,
  pageAriaLabel,
  disabled = false,
}: {
  page: number;
  pages: number;
  onPageChange: (page: number) => void;
  summary: ReactNode;
  prevLabel: string;
  nextLabel: string;
  navLabel: string;
  pageAriaLabel: (pageNumber: number) => string;
  disabled?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-3.5 py-2.5">
      <span className="text-xs text-ink-faint tabular-nums">{summary}</span>
      <nav aria-label={navLabel} className="inline-flex flex-wrap items-center gap-1">
        <Btn variant="plain" disabled={disabled || page === 0} onClick={() => onPageChange(Math.max(0, page - 1))}>
          {prevLabel}
        </Btn>
        {pageNumbers(page, pages).map((n, i) =>
          n === "…" ? (
            <span key={`gap-${i}`} aria-hidden className="px-1 text-xs text-ink-faint">
              …
            </span>
          ) : (
            <button
              key={n}
              type="button"
              aria-label={pageAriaLabel(Number(n) + 1)}
              aria-current={n === page ? "page" : undefined}
              disabled={disabled}
              onClick={() => onPageChange(Number(n))}
              className={`min-w-8 rounded-lg px-2.5 py-2 text-sm font-semibold tabular-nums transition-colors disabled:opacity-50 ${
                n === page ? "bg-pine text-paper" : "border border-line bg-white hover:bg-court/60"
              }`}
            >
              {Number(n) + 1}
            </button>
          ),
        )}
        <Btn variant="plain" disabled={disabled || page + 1 >= pages} onClick={() => onPageChange(page + 1)}>
          {nextLabel}
        </Btn>
      </nav>
    </div>
  );
}
