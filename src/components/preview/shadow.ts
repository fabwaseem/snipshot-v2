import type { LightPosition, ShadowMode } from "@/types";

/**
 * Turns the shadow mode + size + opacity + light direction into a CSS
 * box-shadow value. Returns undefined when no shadow should be drawn.
 */
export function shadowCss(
  mode: ShadowMode,
  size: number,
  opacityPct: number,
  light: LightPosition,
): string | undefined {
  if (mode === "none" || size <= 0) return undefined;
  const alpha = Math.min(1, Math.max(0, opacityPct / 100));
  const color = `rgba(0,0,0,${alpha.toFixed(3)})`;
  switch (mode) {
    case "spread":
      return `0px ${size * 0.3}px ${size * 1.8}px ${color}`;
    case "hug":
      return `0px ${size * 0.18}px ${size * 0.55}px ${color}`;
    case "adaptive":
      // Shadow falls opposite the light source position.
      return `${-light.x * size * 1.1}px ${-light.y * size * 1.1}px ${size * 1.2}px ${color}`;
  }
}

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
