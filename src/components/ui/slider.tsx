import { useCallback, useEffect, useRef, useState } from "react";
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
  /** Kept for API compat — pill slider is already compact. */
  compact?: boolean;
}

/**
 * Pill slider ported from Snipshot v1: filled track with label + value
 * overlaid, and a thin vertical thumb at the fill edge.
 */
export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  className,
}: SliderProps) {
  const [dragging, setDragging] = useState(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const span = Math.max(0.0001, max - min);
  const percentage = Math.max(0, Math.min(100, ((value - min) / span) * 100));

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      const raw = min + ratio * (max - min);
      const stepped = Math.round(raw / step) * step;
      onChange(Math.max(min, Math.min(max, stepped)));
    },
    [min, max, step, onChange],
  );

  useEffect(() => {
    if (!dragging) return;
    function onMove(e: PointerEvent) {
      updateFromClientX(e.clientX);
    }
    function onUp() {
      setDragging(false);
    }
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    document.addEventListener("pointercancel", onUp);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointercancel", onUp);
    };
  }, [dragging, updateFromClientX]);

  function onPointerDown(e: React.PointerEvent) {
    e.preventDefault();
    setDragging(true);
    updateFromClientX(e.clientX);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    let next = value;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") next = value + step;
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown") next = value - step;
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = max;
    else return;
    e.preventDefault();
    onChange(Math.max(min, Math.min(max, next)));
  }

  const display =
    unit === "%" || unit === "°" || unit === "px"
      ? `${Math.round(value)}${unit}`
      : unit
        ? `${value}${unit}`
        : String(value);

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label={label ?? "Slider"}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={display}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={cn(
        "relative h-[30px] w-full cursor-pointer touch-none select-none rounded-[8px] outline-none",
        "focus-visible:ring-1 focus-visible:ring-[var(--color-accent)]",
        className,
      )}
    >
      {/* Track */}
      <div className="absolute inset-0 rounded-[6px] bg-[var(--color-inset)]" />

      {/* Fill */}
      <div
        className="absolute inset-y-0 left-0 rounded-[6px] bg-[var(--color-surface-2)] shadow-[0_1.5px_6px_-3px_rgba(0,0,0,0.4)]"
        style={{ width: `${percentage}%` }}
      />

      {/* Thumb — thin vertical bar at fill edge */}
      <div
        className="absolute top-1.5 bottom-1.5 z-10 w-0.5 rounded-sm bg-[rgba(240,240,240,0.36)] transition-colors duration-150"
        style={{
          // Thumb is 2px wide; pull left by width + 2px inset from fill edge
          left: `clamp(4px, calc(${percentage}% - 6px), calc(100% - 8px))`,
          transition: dragging ? "none" : undefined,
          background: dragging
            ? "rgba(240,240,240,0.7)"
            : "rgba(240,240,240,0.36)",
        }}
      />

      {/* Labels */}
      <div className="pointer-events-none absolute inset-0 flex items-center justify-between px-3">
        {label ? (
          <span className="text-[11px] font-medium text-[var(--color-muted)]">
            {label}
          </span>
        ) : (
          <span />
        )}
        <span className="font-mono text-[11px] font-medium tabular-nums text-[var(--color-fg)]/90">
          {display}
        </span>
      </div>
    </div>
  );
}

/** @deprecated use Slider */
export const LiquidSlider = Slider;
