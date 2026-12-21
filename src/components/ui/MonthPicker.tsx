"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { formatMonth } from "@/lib/format";
import { inputClass } from "./Field";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const POPUP_W = 264;
const POPUP_H = 252;

interface Props {
  id: string;
  /** "YYYY-MM" */
  value: string;
  onChange: (month: string) => void;
  /** Earliest and latest month that can be picked, "YYYY-MM". */
  min: string;
  max: string;
  className?: string;
  "aria-label"?: string;
}

interface Pos {
  top?: number;
  bottom?: number;
  left: number;
}

/**
 * Themed month calendar (replaces the plain dropdown for the date filter).
 * Pick a year with the arrows, then a month. Months outside min/max are disabled.
 * The popup is position:fixed so cards and modals never clip it, and it flips
 * upward when there is no room below. Esc closes it and returns focus to the button.
 */
export function MonthPicker({
  id,
  value,
  onChange,
  min,
  max,
  className,
  ...rest
}: Props) {
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(() => Number(value.slice(0, 4)));
  const [pos, setPos] = useState<Pos | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();

  const minYear = Number(min.slice(0, 4));
  const maxYear = Number(max.slice(0, 4));

  function show() {
    const r = btn.current!.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 8;
    const up = below < POPUP_H && r.top - 8 > below;
    const left = Math.max(8, Math.min(r.left, window.innerWidth - POPUP_W - 8));
    setPos(
      up
        ? { bottom: window.innerHeight - r.top + 4, left }
        : { top: r.bottom + 4, left },
    );
    setYear(Number(value.slice(0, 4))); // open on the year being viewed
    setOpen(true);
  }

  function choose(ym: string) {
    onChange(ym);
    setOpen(false);
    btn.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const target =
      panel.current?.querySelector<HTMLElement>('[aria-pressed="true"]') ??
      panel.current?.querySelector<HTMLElement>("button:not(:disabled)");
    target?.focus();
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !panel.current?.contains(t))
        setOpen(false);
    };
    const away = (e: Event) => {
      if (!panel.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", down);
    window.addEventListener("resize", away);
    window.addEventListener("scroll", away, true);
    return () => {
      document.removeEventListener("mousedown", down);
      window.removeEventListener("resize", away);
      window.removeEventListener("scroll", away, true);
    };
  }, [open]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      btn.current?.focus();
    } else if (e.key === "Tab") {
      setOpen(false);
    }
  }

  const arrow =
    "flex size-8 items-center justify-center rounded-lg border border-line text-muted hover:bg-hover disabled:pointer-events-none disabled:opacity-40";

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={
          rest["aria-label"]
            ? `${rest["aria-label"]}: ${formatMonth(value)}`
            : undefined
        }
        onClick={() => (open ? setOpen(false) : show())}
        className={cn(
          inputClass,
          "flex items-center justify-between gap-2 text-left hover:bg-hover",
          open && "border-brand",
          className,
        )}
      >
        <span className="truncate">{formatMonth(value)}</span>
        <CalendarDays size={16} aria-hidden className="shrink-0 text-muted" />
      </button>

      {open && pos && (
        <div
          ref={panel}
          id={panelId}
          role="dialog"
          aria-label="Choose a month"
          onKeyDown={onKeyDown}
          style={{ top: pos.top, bottom: pos.bottom, left: pos.left }}
          className="fixed z-[60] w-[264px] max-w-[calc(100vw-1rem)] rounded-lg border border-line bg-surface p-3 shadow-md"
        >
          <div className="mb-2 flex items-center justify-between">
            <button
              type="button"
              aria-label="Previous year"
              disabled={year <= minYear}
              onClick={() => setYear((y) => y - 1)}
              className={arrow}
            >
              <ChevronLeft size={16} aria-hidden />
            </button>
            <div
              aria-live="polite"
              className="text-[14px] font-semibold tabular-nums"
            >
              {year}
            </div>
            <button
              type="button"
              aria-label="Next year"
              disabled={year >= maxYear}
              onClick={() => setYear((y) => y + 1)}
              className={arrow}
            >
              <ChevronRight size={16} aria-hidden />
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            {MONTHS.map((name, i) => {
              const ym = `${year}-${String(i + 1).padStart(2, "0")}`;
              const selected = ym === value;
              const outside = ym < min || ym > max;
              return (
                <button
                  key={ym}
                  type="button"
                  aria-pressed={selected}
                  aria-label={formatMonth(ym)}
                  disabled={outside}
                  onClick={() => choose(ym)}
                  className={cn(
                    "min-h-10 rounded-lg border text-[13px] font-semibold disabled:pointer-events-none disabled:opacity-40",
                    selected
                      ? "border-brand bg-brand text-white"
                      : "border-transparent text-ink hover:bg-hover",
                  )}
                >
                  {name}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
