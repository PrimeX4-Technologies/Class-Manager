"use client";

import { X } from "lucide-react";
import { useEffect, useRef } from "react";
import { cn } from "@/lib/cn";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  /** Label for screen readers; the visible title is rendered by ModalHeader. */
  label: string;
  /** "lg" is wider on tablet and desktop, for content with lists. */
  size?: "md" | "lg" | "xl";
  /** Ignore Esc and backdrop clicks, so a long form is not lost by accident. */
  locked?: boolean;
}

/**
 * Responsive modal on the native <dialog> element: focus trap, Esc to close and
 * background inerting come from the browser. Bottom sheet on phones, centred card
 * from 768px up. Children are mounted only while open, so forms reset every time.
 */
export function Modal({
  open,
  onClose,
  children,
  label,
  size = "md",
  locked,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={label}
      onClose={onClose}
      onCancel={(e) => locked && e.preventDefault()}
      onMouseDown={(e) => {
        if (!locked && e.target === ref.current) onClose(); // click on the backdrop
      }}
      className={cn(
        "m-0 mt-auto max-h-[92dvh] w-full max-w-none rounded-t-2xl border border-line bg-surface p-0 text-ink backdrop:bg-black/45",
        "open:flex open:flex-col md:m-auto md:rounded-xl",
        size === "xl"
          ? "md:max-w-4xl"
          : size === "lg"
            ? "md:max-w-2xl"
            : "md:max-w-lg",
      )}
    >
      {open && children}
    </dialog>
  );
}

export function ModalHeader({
  title,
  description,
  onClose,
}: {
  title: string;
  description?: string;
  onClose: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5">
      <div>
        <h2 className="text-base font-bold">{title}</h2>
        {description && (
          <p className="mt-0.5 text-[13px] text-muted">{description}</p>
        )}
      </div>
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="flex size-9 shrink-0 items-center justify-center rounded-lg text-muted hover:bg-hover"
      >
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}

export function ModalBody({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
      {children}
    </div>
  );
}

export function ModalFooter({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col-reverse gap-2 border-t border-line p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:justify-end sm:pb-4">
      {children}
    </div>
  );
}
