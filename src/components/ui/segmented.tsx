import { cn } from "@/lib/utils";
import { PhIcon, type PhIconComponent } from "@/components/ui/icon";

interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  icon?: PhIconComponent;
}

interface SegmentedProps<T extends string> {
  value: T;
  options: SegmentedOption<T>[];
  onChange: (v: T) => void;
  columns?: number;
  size?: "sm" | "md";
  className?: string;
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  columns,
  size = "md",
  className,
}: SegmentedProps<T>) {
  return (
    <div
      className={cn("inset grid gap-0.5 p-0.5", className)}
      style={{
        gridTemplateColumns: `repeat(${columns ?? options.length}, minmax(0, 1fr))`,
      }}
    >
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={cn(
              "group flex flex-col items-center justify-center gap-0.5 rounded-[8px] transition-colors duration-100",
              size === "sm" ? "min-h-8 px-1 py-1" : "min-h-11 px-1 py-1.5",
              active
                ? "bg-[var(--color-surface-2)] text-[var(--color-fg)]"
                : "text-[var(--color-muted)] hover:bg-white/4 hover:text-[var(--color-fg)]",
            )}
          >
            {o.icon && (
              <PhIcon icon={o.icon} active={active} size={size === "sm" ? 14 : 18} />
            )}
            <span className="text-[9px] font-medium uppercase tracking-[0.1em]">
              {o.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

interface ToggleGroupOption<T extends string> {
  id: T;
  label?: string;
  icon?: PhIconComponent;
  title?: string;
}

/** Compact single-row toggle (toolbar tools, scale 1x/2x, panel tabs). */
export function ToggleGroup<T extends string>({
  value,
  options,
  onChange,
  className,
  grow,
}: {
  value: T;
  options: ToggleGroupOption<T>[];
  onChange: (v: T) => void;
  className?: string;
  /** Stretch options evenly across the full width (e.g. 50/50 tabs). */
  grow?: boolean;
}) {
  return (
    <div className={cn("inset flex gap-0.5 p-1", grow && "w-full", className)}>
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            title={o.title ?? o.label}
            onClick={() => onChange(o.id)}
            className={cn(
              "group flex h-8 min-w-8 items-center justify-center rounded-[8px] px-2 text-[11px] font-semibold transition-colors duration-100",
              grow && "min-h-8 flex-1",
              active
                ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
                : "text-[var(--color-muted)] hover:bg-white/6 hover:text-[var(--color-fg)]",
            )}
          >
            {o.icon ? (
              <PhIcon icon={o.icon} active={active} size={15} />
            ) : (
              o.label
            )}
          </button>
        );
      })}
    </div>
  );
}
