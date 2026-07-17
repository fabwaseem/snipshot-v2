import { cn } from "@/lib/utils";

interface SliderProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  className?: string;
  compact?: boolean;
}

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  className,
  compact,
}: SliderProps) {
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div className={cn(compact ? "space-y-0.5" : "space-y-1", className)}>
      {(label || unit !== undefined) && (
        <div className="flex items-baseline justify-between gap-2">
          {label && (
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--color-muted)]">
              {label}
            </span>
          )}
          <span className="font-mono text-[10px] tabular-nums text-[var(--color-faint)]">
            {value}
            {unit}
          </span>
        </div>
      )}
      <input
        type="range"
        className="ui-range"
        style={{ "--fill": `${fill}%` } as React.CSSProperties}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </div>
  );
}

/** @deprecated use Slider */
export const LiquidSlider = Slider;
