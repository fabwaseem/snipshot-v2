import { useEffect, useState } from "react";
import { dataUrlFromCapture } from "@/lib/utils";
import { GRADIENT_CATEGORIES, IMAGE_CATEGORIES, SOLID_COLORS } from "@/lib/background";
import {
  STYLE_COLOR_PRESETS,
  STYLE_CONTROLS,
  STYLE_DEFAULTS,
  type StyleTuning,
} from "@/lib/mockup-style";
import { DEFAULT_WATERMARK } from "@/lib/watermark";
import {
  DEFAULT_SHADOW_SCENE_ID,
  SHADOW_SCENE_DEFAULTS,
  SHADOW_SCENE_IDS,
} from "@/lib/shadow-scenes";
import {
  DEFAULT_SHAPE_PACK,
  SHAPE_LAYOUTS,
  SHAPE_PACKS,
  shapesFromLayout,
  type SceneShape,
  type ShapePackId,
} from "@/lib/shape-scenes";
import type {
  CaptureResult,
  LightPosition,
  MockupStyle,
  SceneType,
  ShadowMode,
  WatermarkConfig,
} from "@/types";

// ---------- Types ----------

export interface Hsl {
  h: number;
  s: number;
  l: number;
}

/** Full visual state a Surprise Me click can set. */
export interface SurpriseLook {
  background: string;
  padding: number;
  cornerRadius: number;
  frameRoundness: number;
  shadowSize: number;
  mockupStyle: MockupStyle;
  /** Per-style customization for the chosen mockup style. */
  styleTuning: StyleTuning;
  shadowMode: ShadowMode;
  shadowOpacity: number;
  shadowBlur: number;
  shadowSpread: number;
  lightPos: LightPosition;
  noiseOpacity: number;
  bgBlur: number;
  scene: SceneType;
  sceneShadowId: string;
  sceneShadowOpacity: number;
  shapePack: ShapePackId;
  shapes: SceneShape[];
  watermark: WatermarkConfig;
}

const MOCKUP_STYLES: MockupStyle[] = [
  "default",
  "glass",
  "inset",
  "border",
  "retro",
  "stack",
];

const SHADOW_MODES: ShadowMode[] = ["none", "shadow"];
const SCENES: SceneType[] = ["none", "shadow", "shapes"];

const ALL_IMAGE_URLS = Object.values(IMAGE_CATEGORIES).flat();
const ALL_GRADIENTS = Object.values(GRADIENT_CATEGORIES).flat();

// ---------- Color utils ----------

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

function clamp01(n: number) {
  return Math.min(1, Math.max(0, n));
}

function wrapHue(h: number) {
  return ((h % 360) + 360) % 360;
}

function hslCss(h: number, s: number, l: number): string {
  return `hsl(${Math.round(wrapHue(h))} ${Math.round(clamp01(s) * 100)}% ${Math.round(clamp01(l) * 100)}%)`;
}

function averageLightness(palette: Hsl[]): number {
  if (!palette.length) return 0.45;
  return palette.reduce((a, c) => a + c.l, 0) / palette.length;
}

// ---------- Palette extraction ----------

/**
 * Downsamples the screenshot and returns ranked hues (plus a neutral fallback
 * when the shot is nearly grayscale).
 */
export async function extractPalette(dataUrl: string): Promise<Hsl[]> {
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error("palette: image load failed"));
    i.src = dataUrl;
  });

  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return fallbackPalette();
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const bins = Array.from({ length: 36 }, () => ({ w: 0, h: 0, s: 0, l: 0 }));
  let grayW = 0;
  let grayL = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const { h, s, l } = rgbToHsl(data[i], data[i + 1], data[i + 2]);
    if (l < 0.04 || l > 0.97) continue;
    if (s < 0.08) {
      grayW += 1;
      grayL += l;
      continue;
    }
    const bin = bins[Math.floor(h / 10) % 36];
    const w = s * (1 - Math.abs(l - 0.5) * 1.4) + 0.05;
    bin.w += w;
    bin.h += h * w;
    bin.s += s * w;
    bin.l += l * w;
  }

  const colors = bins
    .filter((b) => b.w > 0)
    .map((b) => ({ h: b.h / b.w, s: b.s / b.w, l: b.l / b.w, w: b.w }))
    .sort((a, b) => b.w - a.w)
    .slice(0, 6)
    .map(({ h, s, l }) => ({ h, s, l }));

  if (colors.length) return colors;

  // Grayscale / low-chroma shot — invent a pleasant accent around mean lightness.
  const meanL = grayW ? grayL / grayW : 0.45;
  return [
    { h: 210, s: 0.35, l: clamp01(meanL) },
    { h: 280, s: 0.28, l: clamp01(meanL * 0.7) },
    { h: 160, s: 0.3, l: clamp01(meanL * 1.1) },
  ];
}

function fallbackPalette(): Hsl[] {
  return [
    { h: 18, s: 0.85, l: 0.55 },
    { h: 330, s: 0.75, l: 0.5 },
    { h: 265, s: 0.7, l: 0.45 },
  ];
}

// ---------- PRNG ----------

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length) % list.length];
}

function range(rng: () => number, min: number, max: number) {
  return min + rng() * (max - min);
}

function rangeInt(rng: () => number, min: number, max: number) {
  return Math.round(range(rng, min, max));
}

// ---------- Background recipes ----------

type Mood = "vivid" | "pastel" | "dark" | "muted" | "neon" | "mono" | "catalog";

function buildBackground(
  rng: () => number,
  palette: Hsl[],
  mood: Mood,
): string {
  const p0 = palette[0] ?? fallbackPalette()[0];
  const p1 = palette[1] ?? { h: wrapHue(p0.h + 48), s: p0.s, l: p0.l };
  const p2 = palette[2] ?? { h: wrapHue(p0.h + 180), s: p0.s * 0.85, l: p0.l };
  const angle = Math.round(range(rng, 100, 160));

  const c = (h: number, s: number, l: number) => hslCss(h, s, l);

  switch (mood) {
    case "pastel":
      return `linear-gradient(${angle}deg, ${c(p0.h, 0.42, 0.88)}, ${c(p1.h, 0.38, 0.8)}, ${c(p2.h, 0.35, 0.86)})`;
    case "dark":
      return `linear-gradient(${angle}deg, ${c(p0.h, 0.45, 0.14)}, ${c(wrapHue(p0.h + 25), 0.4, 0.07)})`;
    case "muted":
      return `linear-gradient(${angle}deg, ${c(p0.h, 0.28, 0.38)}, ${c(wrapHue(p0.h + 30), 0.32, 0.22)})`;
    case "neon":
      return `linear-gradient(${angle}deg, ${c(p0.h, 0.95, 0.58)} 8%, ${c(p1.h, 0.9, 0.5)} 52%, ${c(p2.h, 0.88, 0.42)} 92%)`;
    case "mono": {
      const solidChance = rng();
      if (solidChance < 0.35) return pick(rng, SOLID_COLORS);
      const base = c(p0.h, 0.08, range(rng, 0.12, 0.22));
      const top = c(p0.h, 0.12, range(rng, 0.28, 0.4));
      return `linear-gradient(${angle}deg, ${top}, ${base})`;
    }
    case "catalog": {
      // Mix in curated assets so surprises aren't only gradients.
      const roll = rng();
      if (roll < 0.35 && ALL_IMAGE_URLS.length) {
        return `url(${pick(rng, ALL_IMAGE_URLS)})`;
      }
      if (roll < 0.7 && ALL_GRADIENTS.length) {
        return pick(rng, ALL_GRADIENTS);
      }
      return `linear-gradient(${angle}deg, ${c(p0.h, clamp01(p0.s * 1.05), 0.55)}, ${c(p1.h, clamp01(p1.s), 0.42)})`;
    }
    case "vivid":
    default:
      return `linear-gradient(${angle}deg, ${c(p0.h, clamp01(p0.s * 1.15), 0.58)}, ${c(p1.h, clamp01(p1.s * 1.05), 0.45)})`;
  }
}

function pickMood(rng: () => number, avgL: number): Mood {
  const weights: [Mood, number][] = [
    ["vivid", 1.2],
    ["pastel", avgL > 0.55 ? 1.4 : 0.7],
    ["dark", avgL < 0.45 ? 1.3 : 0.8],
    ["muted", 0.9],
    ["neon", 0.85],
    ["mono", 0.55],
    ["catalog", 1.1],
  ];
  const total = weights.reduce((a, [, w]) => a + w, 0);
  let r = rng() * total;
  for (const [mood, w] of weights) {
    r -= w;
    if (r <= 0) return mood;
  }
  return "vivid";
}

function stylesForMood(mood: Mood, avgL: number): MockupStyle[] {
  if (mood === "dark" || avgL < 0.35) {
    return ["glass", "border", "stack", "default", "retro"];
  }
  if (mood === "pastel" || avgL > 0.65) {
    return ["default", "glass", "inset", "border", "retro", "stack"];
  }
  return MOCKUP_STYLES;
}

function shadowForStyle(rng: () => number, style: MockupStyle): {
  mode: ShadowMode;
  opacity: number;
  size: number;
  blur: number;
  spread: number;
  light: LightPosition;
} {
  // Soft default bias toward a visible shadow; occasional none.
  let noneChance = 0.18;
  if (style === "stack") noneChance = 0.08;
  if (style === "retro") noneChance = 0.28;
  if (style === "glass") noneChance = 0.12;

  const mode: ShadowMode = rng() < noneChance ? "none" : "shadow";
  const opacity = mode === "none" ? 0 : rangeInt(rng, 28, 78);
  const size = mode === "none" ? 0 : rangeInt(rng, 8, 72);
  const blur = mode === "none" ? 0 : rangeInt(rng, 12, 80);
  const spread = mode === "none" ? 0 : rangeInt(rng, 0, 40);
  const light: LightPosition = {
    x: Math.round(range(rng, -0.9, 0.9) * 100) / 100,
    y: Math.round(range(rng, -0.9, 0.7) * 100) / 100,
  };
  return { mode, opacity, size, blur, spread, light };
}

function hslToHex(h: number, s: number, l: number): string {
  const sat = clamp01(s);
  const lit = clamp01(l);
  const a = sat * Math.min(lit, 1 - lit);
  const f = (n: number) => {
    const k = (n + wrapHue(h) / 30) % 12;
    const c = lit - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * c)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

function pickStyleColor(
  rng: () => number,
  style: MockupStyle,
  palette: Hsl[],
): string {
  if (style === "retro" && rng() < 0.55) {
    return pick(rng, ["#0a0a0a", "#1a1a22", "#3a3a44", "#ffffff", "#ffca3a"]);
  }
  if ((style === "glass" || style === "border") && rng() < 0.5) {
    return pick(rng, ["#ffffff", "#f5f5f7", "#e8e8ed", "#c8c8d0"]);
  }
  if (palette.length && rng() < 0.55) {
    const c = pick(rng, palette);
    const lit =
      style === "retro"
        ? clamp01(0.08 + c.l * 0.35)
        : clamp01(0.4 + c.l * 0.45);
    return hslToHex(c.h, Math.min(0.75, c.s + 0.12), lit);
  }
  return pick(rng, STYLE_COLOR_PRESETS);
}

/**
 * Randomize every exposed control for the chosen mockup style so Surprise Me
 * doesn't just swap the style id while leaving defaults untouched.
 */
function tuningForStyle(
  rng: () => number,
  style: MockupStyle,
  palette: Hsl[],
): StyleTuning {
  const out: StyleTuning = { ...STYLE_DEFAULTS[style] };
  const controls = STYLE_CONTROLS[style];
  if (!controls.length) return out;

  for (const control of controls) {
    switch (control) {
      case "size":
        out.size =
          style === "inset"
            ? rangeInt(rng, 30, 95)
            : style === "glass"
              ? rangeInt(rng, 20, 85)
              : rangeInt(rng, 25, 90);
        break;
      case "opacity":
        out.opacity =
          style === "glass" || style === "stack"
            ? rangeInt(rng, 28, 85)
            : rangeInt(rng, 45, 100);
        break;
      case "gap":
        out.gap = rangeInt(rng, 8, 85);
        break;
      case "weight":
        out.weight = rangeInt(rng, 18, 90);
        break;
      case "layers":
        out.layers = rangeInt(rng, 1, 6);
        break;
      case "angle":
        // Full 360° — direction for stack, rotation for retro.
        out.angle = rangeInt(rng, 0, 360);
        break;
      case "rotation":
        out.rotation = rangeInt(rng, -35, 35);
        break;
      case "color":
        out.color = pickStyleColor(rng, style, palette);
        break;
    }
  }
  return out;
}

// ---------- Fingerprint / history ----------

export function lookFingerprint(look: SurpriseLook): string {
  const t = look.styleTuning;
  return [
    look.background.slice(0, 80),
    look.mockupStyle,
    look.shadowMode,
    look.scene,
    look.sceneShadowId,
    look.sceneShadowOpacity,
    look.shapePack,
    look.shapes.map((s) => `${s.assetId}:${s.x}:${s.y}:${s.scale}`).join("|"),
    look.padding,
    look.cornerRadius,
    look.frameRoundness,
    look.shadowSize,
    look.shadowBlur,
    look.shadowSpread,
    look.shadowOpacity,
    look.noiseOpacity,
    look.bgBlur,
    look.lightPos.x,
    look.lightPos.y,
    t.size,
    t.opacity,
    t.gap,
    t.weight,
    t.layers,
    t.angle,
    t.rotation,
    t.color,
  ].join("|");
}

// ---------- Generator ----------

/**
 * Procedurally builds a complete look from the screenshot palette.
 * Pass recent fingerprints to avoid repeating the last ~N looks.
 * Seed should change every click so the space is effectively unbounded.
 */
export function generateSurpriseLook(
  palette: Hsl[],
  seed: number,
  recent: string[] = [],
): SurpriseLook {
  const colors = palette.length ? palette : fallbackPalette();
  const avgL = averageLightness(colors);
  const recentSet = new Set(recent);

  for (let attempt = 0; attempt < 48; attempt++) {
    const rng = mulberry32((seed + attempt * 9973) >>> 0);
    const mood = pickMood(rng, avgL);
    const background = buildBackground(rng, colors, mood);
    const style = pick(rng, stylesForMood(mood, avgL));
    const shadow = shadowForStyle(rng, style);
    const tuning = tuningForStyle(rng, style, colors);

    // Generous padding for editorial mockups; tighter for border/outline.
    const padBase =
      style === "stack"
        ? rangeInt(rng, 64, 120)
        : style === "border"
          ? rangeInt(rng, 40, 88)
          : rangeInt(rng, 36, 100);

    const corner =
      style === "retro"
        ? rangeInt(rng, 0, 8)
        : style === "glass"
          ? rangeInt(rng, 12, 28)
          : rangeInt(rng, 0, 24);

    // Frame roundness usually subtle; occasional punchy rounded frames.
    const frameRound =
      rng() < 0.55 ? 0 : rng() < 0.75 ? rangeInt(rng, 8, 28) : rangeInt(rng, 32, 72);

    const scene =
      mood === "mono" || mood === "muted"
        ? pick(rng, ["none", "shadow", "none"] as SceneType[])
        : pick(rng, SCENES);

    const noise =
      mood === "dark" || mood === "muted"
        ? rng() < 0.45
          ? rangeInt(rng, 8, 28)
          : 0
        : rng() < 0.22
          ? rangeInt(rng, 6, 18)
          : 0;

    const look: SurpriseLook = {
      background,
      padding: padBase,
      cornerRadius: corner,
      frameRoundness: frameRound,
      shadowSize: shadow.size,
      mockupStyle: style,
      styleTuning: tuning,
      shadowMode: shadow.mode,
      shadowOpacity: shadow.opacity,
      shadowBlur: shadow.blur,
      shadowSpread: shadow.spread,
      lightPos: shadow.light,
      noiseOpacity: noise,
      bgBlur: rng() < 0.35 ? rangeInt(rng, 8, 45) : 0,
      scene,
      sceneShadowId:
        scene === "shadow" ? pick(rng, [...SHADOW_SCENE_IDS]) : DEFAULT_SHADOW_SCENE_ID,
      sceneShadowOpacity:
        scene === "shadow"
          ? rangeInt(rng, 35, 70)
          : SHADOW_SCENE_DEFAULTS.opacity,
      shapePack:
        scene === "shapes" ? pick(rng, [...SHAPE_PACKS]) : DEFAULT_SHAPE_PACK,
      shapes:
        scene === "shapes"
          ? shapesFromLayout(
              rangeInt(rng, 0, SHAPE_LAYOUTS.length - 1),
              `surprise-${seed}`,
            )
          : shapesFromLayout(0, "default"),
      watermark: { ...DEFAULT_WATERMARK },
    };

    const fp = lookFingerprint(look);
    if (!recentSet.has(fp)) return look;
  }

  // Exhausted uniqueness attempts — still return something fresh-ish.
  const rng = mulberry32(seed >>> 0);
  const style = pick(rng, MOCKUP_STYLES);
  return {
    background: buildBackground(rng, colors, "vivid"),
    padding: rangeInt(rng, 48, 96),
    cornerRadius: rangeInt(rng, 8, 22),
    frameRoundness: rangeInt(rng, 0, 24),
    shadowSize: rangeInt(rng, 20, 60),
    mockupStyle: style,
    styleTuning: tuningForStyle(rng, style, colors),
    shadowMode: pick(rng, SHADOW_MODES),
    shadowOpacity: rangeInt(rng, 40, 70),
    shadowBlur: rangeInt(rng, 28, 64),
    shadowSpread: rangeInt(rng, 0, 24),
    lightPos: { x: range(rng, -0.7, 0.7), y: range(rng, -0.7, 0.4) },
    noiseOpacity: 0,
    bgBlur: 0,
    scene: pick(rng, SCENES),
    sceneShadowId: DEFAULT_SHADOW_SCENE_ID,
    sceneShadowOpacity: SHADOW_SCENE_DEFAULTS.opacity,
    shapePack: DEFAULT_SHAPE_PACK,
    shapes: shapesFromLayout(0, "default"),
    watermark: { ...DEFAULT_WATERMARK },
  };
}

/** Palette-matched gradient swatches for the Frame tab. */
export function buildMatchedBackgrounds(palette: Hsl[]): string[] {
  if (!palette.length) return [];
  const moods: Mood[] = ["vivid", "pastel", "dark", "neon", "muted", "vivid"];
  return moods.map((mood, i) =>
    buildBackground(mulberry32(i * 1337 + 1), palette, mood),
  );
}

/** @deprecated use buildMatchedBackgrounds */
export const buildMagicBackgrounds = buildMatchedBackgrounds;

/** @deprecated kept for any leftover callers */
export function buildMagicPresets(palette: Hsl[]) {
  return buildMatchedBackgrounds(palette).map((background, i) => ({
    name: `Look ${i + 1}`,
    background,
    padding: 64,
    cornerRadius: 16,
    mockupStyle: "default" as MockupStyle,
    shadowMode: "shadow" as ShadowMode,
    shadowOpacity: 55,
  }));
}

// ---------- Hook ----------

const paletteCache = new WeakMap<CaptureResult, Promise<Hsl[]>>();

export function useImagePalette(screenshot: CaptureResult | null): Hsl[] {
  const [palette, setPalette] = useState<Hsl[]>([]);
  useEffect(() => {
    if (!screenshot) {
      setPalette([]);
      return;
    }
    let cancelled = false;
    let promise = paletteCache.get(screenshot);
    if (!promise) {
      promise = extractPalette(dataUrlFromCapture(screenshot.data)).catch(
        () => fallbackPalette(),
      );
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

/** @deprecated use useImagePalette */
export const useMagicPalette = useImagePalette;

// ---------- Noise tile ----------

let noiseTile: HTMLCanvasElement | null = null;

export function getNoiseTile(): HTMLCanvasElement {
  if (noiseTile) return noiseTile;
  const size = 128;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  const image = ctx.createImageData(size, size);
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
