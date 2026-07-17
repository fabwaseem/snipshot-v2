import type { LightPosition, ShadowMode } from "@/types";

/**
 * Turns shadow settings into a CSS box-shadow value.
 * - size → offset distance (cast length opposite the light)
 * - blur → soft edge
 * - spread → expands/contracts the shadow before blur
 */
export function shadowCss(
  mode: ShadowMode,
  size: number,
  opacityPct: number,
  light: LightPosition,
  blurPct: number,
  spreadPct: number,
): string | undefined {
  if (mode === "none") return undefined;
  if (size <= 0 && blurPct <= 0 && spreadPct <= 0) return undefined;
  const alpha = Math.min(1, Math.max(0, opacityPct / 100));
  if (alpha <= 0) return undefined;
  const color = `rgba(0,0,0,${alpha.toFixed(3)})`;
  const ox = -light.x * size;
  const oy = -light.y * size;
  const blur = Math.max(0, blurPct);
  const spread = Math.max(0, spreadPct * 0.45);
  return `${ox.toFixed(1)}px ${oy.toFixed(1)}px ${blur.toFixed(1)}px ${spread.toFixed(1)}px ${color}`;
}

export const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
