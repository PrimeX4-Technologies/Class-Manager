import { cn } from "@/lib/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "soft"
  | "ghost"
  | "danger";

/**
 * primary   solid brand      the ONE main action of a view (Save, Add, Approve)
 * secondary outlined         other actions (Edit, Cancel, Mark all present)
 * soft      brand text       open / view actions in tables (View). Brand tint on hover
 * ghost     plain text       low-priority actions
 * danger    outlined red     destructive actions (Reject, Suspend)
 */
const VARIANTS: Record<ButtonVariant, string> = {
  primary:
    "border-brand bg-brand text-white hover:border-brand-dark hover:bg-brand-dark",
  secondary:
    "border-line bg-surface text-ink hover:border-brand hover:bg-hover hover:text-brand-dark",
  soft: "border-transparent bg-transparent text-brand-dark hover:bg-brand-soft",
  ghost:
    "border-transparent bg-transparent text-muted hover:bg-hover hover:text-ink",
  danger:
    "border-danger-soft bg-surface text-danger hover:border-danger hover:bg-danger-soft",
};

/**
 * Same look for <button> and for links that should look like buttons.
 * Hover and press are animated (150 ms), and a leading icon scales slightly on hover.
 * Motion is switched off for users who prefer reduced motion.
 */
export function buttonClass(
  variant: ButtonVariant = "secondary",
  size: "sm" | "md" = "md",
  className?: string,
) {
  return cn(
    "group inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold",
    "transition-[color,background-color,border-color,transform] duration-150 ease-out active:translate-y-px",
    "[&>svg]:shrink-0 [&>svg]:transition-transform [&>svg]:duration-150 hover:[&>svg]:scale-110",
    "motion-reduce:transition-none motion-reduce:active:translate-y-0 motion-reduce:hover:[&>svg]:scale-100",
    "disabled:pointer-events-none disabled:opacity-45",
    size === "md" ? "min-h-10 px-3.5 text-[13px]" : "min-h-8 px-2.5 text-xs",
    VARIANTS[variant],
    className,
  );
}

interface Props extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: "sm" | "md";
}

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...rest
}: Props) {
  return (
    <button
      type={type}
      className={buttonClass(variant, size, className)}
      {...rest}
    />
  );
}
