/**
 * Padding that scales with the screenshot so a fixed 48px
 * doesn't look tiny on 4K captures or huge on small snips.
 *
 * Tuned so ~48px feels right around 960px on the short side.
 */

const REFERENCE_MIN_SIDE = 960;
const DEFAULT_RATIO = 68 / REFERENCE_MIN_SIDE; // ≈ 0.05

export function clampInt(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, Math.round(n)));
}

/** Soft ceiling for the padding slider / defaults. */
export function maxPaddingForImage(width: number, height: number) {
  const minSide = Math.min(width, height);
  return Math.max(80, Math.floor(minSide / 3));
}

/**
 * Default frame padding for a newly loaded image.
 * Small shot (~800px) → ~40px; FHD (~1080) → ~54px; 4K (~2160) → ~108px.
 */
export function defaultPaddingForImage(width: number, height: number) {
  const minSide = Math.max(1, Math.min(width, height));
  const raw = minSide * DEFAULT_RATIO;
  return clampInt(raw, 24, maxPaddingForImage(width, height));
}

/**
 * Scale a padding range that was authored for REFERENCE_MIN_SIDE
 * up/down to the current image.
 */
export function scalePaddingRange(
  width: number,
  height: number,
  lo: number,
  hi: number,
): [number, number] {
  const minSide = Math.max(1, Math.min(width, height));
  const factor = minSide / REFERENCE_MIN_SIDE;
  const max = maxPaddingForImage(width, height);
  const scaledLo = clampInt(lo * factor, 16, max);
  const scaledHi = clampInt(hi * factor, scaledLo, max);
  return [scaledLo, scaledHi];
}
