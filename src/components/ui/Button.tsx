import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "border-brand bg-brand text-white hover:bg-brand-dark",
  secondary: "border-line bg-surface text-ink hover:bg-hover",
  ghost: "border-transparent bg-transparent text-muted hover:bg-hover",
  danger: "border-danger-soft bg-surface text-danger hover:bg-danger-soft",
};

/** Same look for <button> and for links that should look like buttons. */
export function buttonClass(
  variant: ButtonVariant = "secondary",
  size: "sm" | "md" = "md",
  className?: string,
) {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-lg border font-semibold transition-colors disabled:cursor-default disabled:opacity-45",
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
