interface LiquidSliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
}

export function LiquidSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
}: LiquidSliderProps) {
  const fill = max > min ? ((value - min) / (max - min)) * 100 : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between">
        <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-[var(--color-muted)]">
          {label}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-[var(--color-fg)]/80">
          {value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        className="liquid-range"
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
