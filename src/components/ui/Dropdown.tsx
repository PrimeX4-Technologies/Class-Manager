"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { inputClass } from "./Field";

export interface Option {
  value: string;
  label: string;
}

/** inputClass without its w-full: the dropdown sizes itself (see below). */
const BASE = inputClass.replace(/\bw-full\b/, "").trim();
/** Callers that pass their own width class (w-44, sm:w-40...) keep that width. */
const HAS_WIDTH = /(^|\s)(?:[a-z0-9]+:)*w-/;

interface Props {
  id: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  "aria-label"?: string;
  invalid?: boolean;
  /** Stretch to the width of the parent. Use for fields inside forms and modals. */
  fullWidth?: boolean;
}

interface Pos {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  max: number;
}

/**
 * Themed replacement for <select>. Keyboard: arrows, Home/End, Enter/Space, Esc.
 * The list is position:fixed, so it is never clipped by a scrolling modal or card,
 * and it flips upward when there is not enough room below.
 */
export function Dropdown({
  id,
  value,
  options,
  onChange,
  placeholder = "Select…",
  className,
  disabled,
  invalid,
  fullWidth,
  ...rest
}: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [pos, setPos] = useState<Pos | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const listId = useId();
  const selected = options.find((o) => o.value === value);
  // Default: the button is as wide as its longest option, so it never jumps and never fills the row.
  const fit = !fullWidth && !HAS_WIDTH.test(className ?? "");

  function show() {
    const r = btn.current!.getBoundingClientRect();
    const below = window.innerHeight - r.bottom - 8;
    const above = r.top - 8;
    const up = below < 200 && above > below;
    setPos(
      up
        ? {
            bottom: window.innerHeight - r.top + 4,
            left: r.left,
            width: r.width,
            max: Math.min(264, above),
          }
        : {
            top: r.bottom + 4,
            left: r.left,
            width: r.width,
            max: Math.min(264, below),
          },
    );
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    );
    setOpen(true);
  }

  function choose(i: number) {
    onChange(options[i].value);
    setOpen(false);
    btn.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !list.current?.contains(t))
        setOpen(false);
    };
    const away = (e: Event) => {
      if (!list.current?.contains(e.target as Node)) setOpen(false);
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

  useEffect(() => {
    if (open)
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function onKeyDown(e: React.KeyboardEvent) {
    const last = options.length - 1;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
        e.preventDefault();
        show();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setActive((a) => Math.min(last, a + 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((a) => Math.max(0, a - 1));
        break;
      case "Home":
        e.preventDefault();
        setActive(0);
        break;
      case "End":
        e.preventDefault();
        setActive(last);
        break;
      case "Enter":
      case " ":
        e.preventDefault();
        choose(active);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        break; // keep the modal open
      case "Tab":
        setOpen(false);
        break;
    }
  }

  return (
    <>
      <button
        ref={btn}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open ? `${listId}-${active}` : undefined}
        aria-invalid={invalid || undefined}
        aria-label={rest["aria-label"]}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        className={cn(
          BASE,
          fit ? "w-fit max-w-full" : "w-full",
          "flex items-center justify-between gap-2 text-left hover:bg-hover disabled:opacity-50",
          open && "border-brand",
          invalid && "border-danger",
          className,
        )}
      >
        <span className="grid min-w-0 flex-1">
          <span
            className={cn(
              "col-start-1 row-start-1 truncate",
              !selected && "text-muted",
            )}
          >
            {selected ? selected.label : placeholder}
          </span>
          {fit &&
            [placeholder, ...options.map((o) => o.label)].map((l, i) => (
              <span
                key={i}
                aria-hidden
                className="invisible col-start-1 row-start-1 h-0 overflow-hidden whitespace-nowrap"
              >
                {l}
              </span>
            ))}
        </span>
        <ChevronDown
          size={16}
          aria-hidden
          className={cn(
            "shrink-0 text-muted transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open && pos && (
        <ul
          ref={list}
          id={listId}
          role="listbox"
          style={{
            top: pos.top,
            bottom: pos.bottom,
            left: pos.left,
            minWidth: pos.width,
            maxHeight: pos.max,
          }}
          className="fixed z-[60] max-w-[calc(100vw-1rem)] overflow-auto rounded-lg border border-line bg-surface p-1 shadow-md"
        >
          {options.map((o, i) => {
            const sel = o.value === value;
            return (
              <li
                key={o.value}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={sel}
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
                className={cn(
                  "flex min-h-9 cursor-pointer items-center justify-between gap-3 rounded-md px-2.5 py-1.5 text-[13.5px]",
                  i === active && "bg-hover",
                  sel && "font-semibold text-brand-dark",
                )}
              >
                <span>{o.label}</span>
                {sel && <Check size={15} aria-hidden className="shrink-0" />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
