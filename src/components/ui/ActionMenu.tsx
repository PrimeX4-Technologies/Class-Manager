"use client";

import { Ellipsis } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export interface MenuItem {
  label: string;
  onSelect: () => void;
}

/** "More actions" menu. The list is position:fixed so tables and modals never clip it. Arrows, Home, End, Esc work. */
export function ActionMenu({
  label,
  items,
}: {
  label: string;
  items: MenuItem[];
}) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{
    top?: number;
    bottom?: number;
    right: number;
  } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  function show() {
    const r = btn.current!.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    const up = below < items.length * 40 + 16 && r.top > below;
    const right = window.innerWidth - r.right;
    setPos(
      up
        ? { bottom: window.innerHeight - r.top + 4, right }
        : { top: r.bottom + 4, right },
    );
    setOpen(true);
  }

  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLElement>("button")?.focus();
    const down = (e: MouseEvent) => {
      const t = e.target as Node;
      if (!btn.current?.contains(t) && !menu.current?.contains(t))
        setOpen(false);
    };
    const away = () => setOpen(false);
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
    const els = [
      ...(menu.current?.querySelectorAll<HTMLElement>("button") ?? []),
    ];
    const i = els.indexOf(document.activeElement as HTMLElement);
    const focus = (n: number) => els[(n + els.length) % els.length]?.focus();
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        focus(i + 1);
        break;
      case "ArrowUp":
        e.preventDefault();
        focus(i - 1);
        break;
      case "Home":
        e.preventDefault();
        focus(0);
        break;
      case "End":
        e.preventDefault();
        focus(els.length - 1);
        break;
      case "Escape":
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        btn.current?.focus();
        break;
      case "Tab":
        setOpen(false);
        break;
    }
  }

  if (items.length === 0) return null;
  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => (open ? setOpen(false) : show())}
        className="flex size-8 items-center justify-center rounded-lg border border-line bg-surface text-muted hover:bg-hover"
      >
        <Ellipsis size={16} aria-hidden />
      </button>
      {open && pos && (
        <ul
          ref={menu}
          role="menu"
          onKeyDown={onKeyDown}
          style={pos}
          className="fixed z-[60] min-w-44 rounded-lg border border-line bg-surface p-1 shadow-md"
        >
          {items.map((it) => (
            <li key={it.label} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  it.onSelect();
                }}
                className="flex min-h-10 w-full items-center rounded-md px-2.5 text-left text-[13.5px] font-medium hover:bg-hover focus:bg-hover focus:outline-none"
              >
                {it.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
