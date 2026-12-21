import { cn } from "@/lib/cn";

export type BadgeTone = "neutral" | "brand" | "ok" | "warn" | "danger";

const SOFT: Record<BadgeTone, string> = {
  neutral: "bg-neutral-soft text-neutral",
  brand: "bg-brand-soft text-brand-dark",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
};
const SOLID: Record<BadgeTone, string> = {
  neutral: "bg-neutral text-white",
  brand: "bg-brand text-white",
  ok: "bg-ok text-white",
  warn: "bg-warn text-white",
  danger: "bg-danger text-white",
};

/**
 * Small COUNT or short label (14, New). For a STATUS use StatusPill (dot + text) instead.
 * "solid" is for badges that sit on top of an icon.
 */
export function Badge({
  tone = "neutral",
  solid,
  className,
  ...rest
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: BadgeTone;
  solid?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-block min-w-5 rounded-full px-1.5 py-0.5 text-center text-[11px] font-bold leading-4",
        solid ? SOLID[tone] : SOFT[tone],
        className,
      )}
      {...rest}
    />
  );
}
