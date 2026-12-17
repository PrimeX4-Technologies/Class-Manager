"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";
import { Dropdown } from "./Dropdown";

interface Props {
  page: number;
  pageSize: number;
  total: number;
  sizes?: number[];
  noun?: string;
  onPage: (page: number) => void;
  onSize?: (size: number) => void;
}

/** 1 … 4 5 6 … 20 style list so long tables stay usable on a phone. */
function pageList(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
  const set = new Set([1, pages, page - 1, page, page + 1]);
  const nums = [...set]
    .filter((n) => n >= 1 && n <= pages)
    .sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  nums.forEach((n, i) => {
    if (i > 0 && n - nums[i - 1] > 1) out.push("…");
    out.push(n);
  });
  return out;
}

function Btn({
  label,
  active,
  disabled,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-current={active ? "page" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "flex size-9 items-center justify-center rounded-lg border border-line text-[13px] font-semibold disabled:opacity-40",
        active
          ? "border-brand bg-brand text-white"
          : "bg-surface text-ink hover:bg-hover",
      )}
    >
      {children}
    </button>
  );
}

export function Pagination({
  page,
  pageSize,
  total,
  sizes,
  noun = "items",
  onPage,
  onSize,
}: Props) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pages);
  const from = total === 0 ? 0 : (current - 1) * pageSize + 1;
  const to = Math.min(current * pageSize, total);

  return (
    <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3 text-[13px] text-muted">
      <span>
        Showing {from}–{to} of {total} {noun}
      </span>
      <div className="ml-auto flex flex-wrap items-center gap-1.5">
        {sizes && onSize && (
          <Dropdown
            id="page-size"
            aria-label="Rows per page"
            className="min-h-9 w-[4.5rem]"
            value={String(pageSize)}
            onChange={(v) => onSize(+v)}
            options={sizes.map((n) => ({ value: String(n), label: String(n) }))}
          />
        )}
        <Btn
          label="Previous page"
          disabled={current === 1}
          onClick={() => onPage(current - 1)}
        >
          <ChevronLeft size={16} aria-hidden />
        </Btn>
        {pageList(current, pages).map((n, i) =>
          n === "…" ? (
            <span key={`gap${i}`} aria-hidden className="px-1">
              …
            </span>
          ) : (
            <Btn
              key={n}
              label={`Page ${n}`}
              active={n === current}
              onClick={() => onPage(n)}
            >
              {n}
            </Btn>
          ),
        )}
        <Btn
          label="Next page"
          disabled={current === pages}
          onClick={() => onPage(current + 1)}
        >
          <ChevronRight size={16} aria-hidden />
        </Btn>
      </div>
    </div>
  );
}
