import { useState } from "react";
import { CaretDown } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { PhIcon } from "@/components/ui/icon";

interface SectionProps {
  label: string;
  children: React.ReactNode;
  className?: string;
}

export function Section({ label, children, className }: SectionProps) {
  return (
    <section className={cn("space-y-[var(--space-control)]", className)}>
      <div className="text-[9px] font-semibold uppercase tracking-[0.16em] text-[var(--color-faint)]">
        {label}
      </div>
      {children}
    </section>
  );
}

interface SwatchGridProps {
  items: string[];
  isSelected: (item: string) => boolean;
  onSelect: (item: string) => void;
  renderStyle: (item: string) => React.CSSProperties;
  limit?: number;
  cols?: number;
}

export function SwatchGrid({
  items,
  isSelected,
  onSelect,
  renderStyle,
  limit = 7,
  cols = 4,
}: SwatchGridProps) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, limit);
  const hasMore = items.length > limit;

  return (
    <div
      className="grid gap-1"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {visible.map((item, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(item)}
          className={cn(
            "aspect-square rounded-[var(--radius-xs)] border border-[var(--color-border)] bg-cover bg-center transition-transform duration-100 hover:scale-[1.04]",
            isSelected(item) &&
              "ring-1 ring-[var(--color-accent)] ring-offset-1 ring-offset-[var(--color-bg)]",
          )}
          style={renderStyle(item)}
        />
      ))}
      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inset flex aspect-square items-center justify-center text-[var(--color-muted)] hover:text-[var(--color-fg)]"
          title={expanded ? "Show less" : `+${items.length - limit}`}
        >
          <PhIcon
            icon={CaretDown}
            active={expanded}
            size={14}
            className={cn("transition-transform", expanded && "rotate-180")}
          />
        </button>
      )}
    </div>
  );
}

interface ChoiceTileProps {
  active?: boolean;
  onClick?: () => void;
  label?: string;
  children: React.ReactNode;
  className?: string;
  aspect?: string;
}

/** Selectable preview tile used by style / scene / shadow grids. */
export function ChoiceTile({
  active,
  onClick,
  label,
  children,
  className,
  aspect = "4/3",
}: ChoiceTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "group overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)] text-left transition-colors",
        active
          ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
          : "hover:border-[var(--color-border-strong)]",
        className,
      )}
    >
      <div
        className="relative bg-[var(--color-inset)]"
        style={{ aspectRatio: aspect }}
      >
        {children}
      </div>
      {label && (
        <div className="truncate px-1 py-0.5 text-center text-[9px] text-[var(--color-muted)] group-hover:text-[var(--color-fg)]">
          {label}
        </div>
      )}
    </button>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px bg-[var(--color-border)]", className)} />;
}

export function Field({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-7 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)] px-2 text-[12px] text-[var(--color-fg)] outline-none placeholder:text-[var(--color-faint)] focus:border-[var(--color-accent)]",
        className,
      )}
      {...props}
    />
  );
}

export function SelectField({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-7 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)] px-2 text-[12px] text-[var(--color-fg)] outline-none focus:border-[var(--color-accent)]",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
