"use client";

import { AlertTriangle, CheckCircle2, X, XCircle } from "lucide-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "@/lib/cn";
import { dismiss, getToasts, subscribe, type Toast } from "@/lib/toast";

const NONE: Toast[] = [];
const STYLE = {
  ok: ["text-ok", CheckCircle2],
  warn: ["text-warn", AlertTriangle],
  danger: ["text-danger", XCircle],
} as const;

/** Notifications in the top-right corner. A popover, so they also show above open dialogs. */
export function Toaster() {
  const toasts = useSyncExternalStore(subscribe, getToasts, () => NONE);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el?.showPopover) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (toasts.length) el.showPopover(); // re-opening moves it above any dialog
  }, [toasts]);

  return (
    <div
      ref={box}
      popover="manual"
      role="status"
      aria-live="polite"
      className="fixed bottom-auto left-auto right-3 top-[calc(0.75rem+env(safe-area-inset-top))] m-0 w-80 max-w-[calc(100vw-1.5rem)] space-y-2 overflow-visible border-0 bg-transparent p-0"
    >
      {toasts.map((t) => {
        const [color, Icon] = STYLE[t.tone];
        return (
          <div
            key={t.id}
            className="flex items-center gap-2.5 rounded-lg border border-line bg-surface py-1.5 pl-3 pr-1.5 text-[13px] font-semibold text-ink shadow-md"
          >
            <Icon size={18} aria-hidden className={cn("shrink-0", color)} />
            <span className="min-w-0 flex-1 break-words">{t.text}</span>
            <button
              type="button"
              aria-label="Dismiss notification"
              onClick={() => dismiss(t.id)}
              className="flex size-8 shrink-0 items-center justify-center rounded-md text-muted hover:bg-hover"
            >
              <X size={15} aria-hidden />
            </button>
          </div>
        );
      })}
    </div>
  );
}
