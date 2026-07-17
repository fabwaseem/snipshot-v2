import { useEffect, useState } from "react";
import { dataUrlFromCapture } from "@/lib/utils";
import type { CaptureResult, MockupStyle, ShadowMode } from "@/types";

// ---------- Palette extraction ----------

interface Hsl {
  h: number;
  s: number;
  l: number;
}

function rgbToHsl(r: number, g: number, b: number): Hsl {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === r) h = ((g - b) / d + (g < b ? 6 : 0)) / 6;
  else if (max === g) h = ((b - r) / d + 2) / 6;
  else h = ((r - g) / d + 4) / 6;
  return { h: h * 360, s, l };
}

function hslCss(h: number, s: number, l: number): string {
  return `hsl(${Math.round(h)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

/**
 * Samples the screenshot at low resolution and returns the most prominent
 * saturated hues plus overall lightness, for generating matching backgrounds.
 */
async function extractPalette(dataUrl: string): Promise<Hsl[]> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("palette: image load failed"));
    i.src = dataUrl;
  });

  const size = 48;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return [];
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  // Bucket hues into 24 bins weighted by saturation so vivid colors win.
  const bins = new Array(24).fill(0).map(() => ({ w: 0, h: 0, s: 0, l: 0 }));
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const { h, s, l } = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (s < 0.12 || l < 0.06 || l > 0.96) continue;
    const bin = bins[Math.floor(h / 15) % 24];
    const w = s * (1 - Math.abs(l - 0.5));
    bin.w += w;
    bin.h += h * w;
    bin.s += s * w;
    bin.l += l * w;
  }

  return bins
    .filter((b) => b.w > 0)
    .map((b) => ({ h: b.h / b.w, s: b.s / b.w, l: b.l / b.w, w: b.w }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 4)
    .map(({ h, s, l }) => ({ h, s, l }));
}

// ---------- Magic backgrounds ----------

/** Builds gradient backgrounds derived from the screenshot's own colors. */
export function buildMagicBackgrounds(palette: Hsl[]): string[] {
  if (!palette.length) return [];
  const primary = palette[0];
  const secondary = palette[1] ?? {
    h: (primary.h + 40) % 360,
    s: primary.s,
    l: primary.l,
  };
  const tertiary = palette[2] ?? {
    h: (primary.h + 180) % 360,
    s: primary.s * 0.8,
    l: primary.l,
  };
  const p = (h: number, s: number, l: number) =>
    hslCss(((h % 360) + 360) % 360, Math.min(1, Math.max(0, s)), Math.min(0.95, Math.max(0.05, l)));

  return [
    // Vivid two-tone
    `linear-gradient(135deg, ${p(primary.h, primary.s * 1.1, 0.55)}, ${p(secondary.h, secondary.s, 0.45)})`,
    // Soft pastel
    `linear-gradient(120deg, ${p(primary.h, 0.5, 0.85)}, ${p(secondary.h, 0.45, 0.78)}, ${p(tertiary.h, 0.4, 0.82)})`,
    // Deep dark
    `linear-gradient(140deg, ${p(primary.h, 0.55, 0.16)}, ${p(primary.h + 30, 0.5, 0.09)})`,
    // Triple sweep
    `linear-gradient(140deg, ${p(primary.h, 0.9, 0.6)} 10%, ${p(secondary.h, 0.85, 0.5)} 50%, ${p(tertiary.h, 0.8, 0.4)} 90%)`,
    // Muted analogous
    `linear-gradient(160deg, ${p(primary.h - 20, 0.35, 0.35)}, ${p(primary.h + 20, 0.4, 0.22)})`,
    // Bright glow
    `linear-gradient(115deg, ${p(primary.h, 0.75, 0.7)}, ${p(primary.h + 60, 0.7, 0.55)})`,
  ];
}

// ---------- Magic presets ----------

export interface MagicPreset {
  name: string;
  background: string;
  padding: number;
  cornerRadius: number;
  mockupStyle: MockupStyle;
  shadowMode: ShadowMode;
  shadowOpacity: number;
}

/** Full look combos (background + frame settings) built from the palette. */
export function buildMagicPresets(palette: Hsl[]): MagicPreset[] {
  const bgs = buildMagicBackgrounds(palette);
  if (!bgs.length) return [];
  return [
    {
      name: "Vivid",
      background: bgs[0],
      padding: 64,
      cornerRadius: 16,
      mockupStyle: "default",
      shadowMode: "spread",
      shadowOpacity: 60,
    },
    {
      name: "Pastel card",
      background: bgs[1],
      padding: 80,
      cornerRadius: 20,
      mockupStyle: "card",
      shadowMode: "hug",
      shadowOpacity: 45,
    },
    {
      name: "Midnight glass",
      background: bgs[2],
      padding: 72,
      cornerRadius: 18,
      mockupStyle: "liquid-glass",
      shadowMode: "spread",
      shadowOpacity: 70,
    },
    {
      name: "Sweep stack",
      background: bgs[3],
      padding: 88,
      cornerRadius: 16,
      mockupStyle: "stack",
      shadowMode: "adaptive",
      shadowOpacity: 55,
    },
    {
      name: "Muted outline",
      background: bgs[4],
      padding: 64,
      cornerRadius: 12,
      mockupStyle: "outline",
      shadowMode: "none",
      shadowOpacity: 50,
    },
    {
      name: "Glow border",
      background: bgs[5],
      padding: 72,
      cornerRadius: 18,
      mockupStyle: "border",
      shadowMode: "spread",
      shadowOpacity: 50,
    },
  ];
}

// ---------- Hook with per-screenshot cache ----------

const paletteCache = new WeakMap<CaptureResult, Promise<Hsl[]>>();

export function useMagicPalette(screenshot: CaptureResult | null): Hsl[] {
  const [palette, setPalette] = useState<Hsl[]>([]);
  useEffect(() => {
    if (!screenshot) {
      setPalette([]);
      return;
    }
    let cancelled = false;
    let promise = paletteCache.get(screenshot);
    if (!promise) {
      promise = extractPalette(dataUrlFromCapture(screenshot.data)).catch(() => []);
      paletteCache.set(screenshot, promise);
    }
    promise.then((p) => {
      if (!cancelled) setPalette(p);
    });
    return () => {
      cancelled = true;
    };
  }, [screenshot]);
  return palette;
}

// ---------- Noise tile ----------

let noiseTile: HTMLCanvasElement | null = null;

/** Deterministic grayscale noise tile for the background-effects overlay. */
export function getNoiseTile(): HTMLCanvasElement {
  if (noiseTile) return noiseTile;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
  // xorshift PRNG for a stable tile across sessions/exports.
  let seed = 0x9e3779b9;
  for (let i = 0; i < image.data.length; i += 4) {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    const v = (seed >>> 0) % 256;
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  noiseTile = canvas;
  return canvas;
}
