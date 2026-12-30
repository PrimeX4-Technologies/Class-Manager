import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/cn";

const TONES = {
  brand: "bg-brand-soft text-brand-dark",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};

/** Top row of a summary card, as in Figma: label on the left, tinted icon on the right. */
export function KpiLabel({
  label,
  icon: Icon,
  tone = "brand",
}: {
  label: string;
  icon?: LucideIcon;
  tone?: keyof typeof TONES;
}) {
  return (
    <div className="flex items-start justify-between gap-2 text-xs font-semibold text-muted">
      <span className="min-w-0">{label}</span>
      {Icon && (
        <span
          aria-hidden
          className={cn(
            "flex size-7 shrink-0 items-center justify-center rounded-lg",
            TONES[tone],
          )}
        >
          <Icon size={15} />
        </span>
      )}
    </div>
  );
}
