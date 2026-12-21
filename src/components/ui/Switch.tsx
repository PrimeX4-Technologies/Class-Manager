import { cn } from "@/lib/cn";

/** On/off toggle. Pair it with visible text (On / Off): state is never shown by colour alone. */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors duration-150 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transition-none",
        checked ? "bg-brand" : "bg-muted",
      )}
    >
      <span
        aria-hidden
        className={cn(
          "size-[22px] rounded-full bg-white transition-transform duration-150 motion-reduce:transition-none",
          checked ? "translate-x-[23px]" : "translate-x-[3px]",
        )}
      />
    </button>
  );
}
