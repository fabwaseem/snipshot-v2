import type { MockupStyle } from "@/types";

export type StyleControl =
  | "size"
  | "opacity"
  | "color"
  | "gap"
  | "weight"
  | "layers"
  | "angle"
  | "rotation";

export interface StyleTuning {
  /** 0–100. Scales padding, offset, or inset depth. */
  size: number;
  /** 0–100. Strength of the decorative fill / shadow / stroke. */
  opacity: number;
  /** Primary tint — plate, stroke, or layer color depending on style. */
  color: string;
  /** 0–100. Gap between the image and the border stroke. */
  gap: number;
  /** 0–100. Border / stroke thickness. */
  weight: number;
  /** Number of background stack layers (1–6). */
  layers: number;
  /** Stack offset direction in degrees (0 = right, 90 = down). */
  angle: number;
  /** Per-layer twist in degrees (each layer multiplies this). */
  rotation: number;
}

const BASE = { gap: 0, weight: 50, layers: 2, angle: 135, rotation: 0 };

export const STYLE_DEFAULTS: Record<MockupStyle, StyleTuning> = {
  default: { size: 50, opacity: 100, color: "#ffffff", ...BASE },
  glass: { size: 50, opacity: 55, color: "#ffffff", ...BASE },
  inset: { size: 50, opacity: 55, color: "#000000", ...BASE },
  border: { size: 50, opacity: 100, color: "#ffffff", gap: 40, weight: 45, layers: 2, angle: 135, rotation: 0 },
  retro: { size: 50, opacity: 95, color: "#0a0a0a", gap: 0, weight: 50, layers: 2, angle: 45, rotation: 0 },
  stack: {
    size: 50,
    opacity: 55,
    color: "#ffffff",
    gap: 0,
    weight: 50,
    layers: 2,
    angle: 135,
    rotation: 0,
  },
};

/** Which controls to show for each style. Default has none. */
export const STYLE_CONTROLS: Record<MockupStyle, StyleControl[]> = {
  default: [],
  glass: ["size", "opacity", "color"],
  inset: ["size", "opacity"],
  border: ["gap", "weight", "opacity", "color"],
  retro: ["size", "angle", "opacity", "color"],
  stack: ["layers", "size", "angle", "rotation", "opacity", "color"],
};

/** Human labels — size means different things per style. */
export const STYLE_CONTROL_LABELS: Record<
  MockupStyle,
  Partial<Record<StyleControl, string>>
> = {
  default: {},
  glass: { size: "Padding", opacity: "Opacity", color: "Tint" },
  inset: { size: "Depth", opacity: "Intensity" },
  border: {
    gap: "Gap",
    weight: "Weight",
    opacity: "Opacity",
    color: "Color",
  },
  retro: {
    size: "Offset",
    angle: "Rotation",
    opacity: "Opacity",
    color: "Color",
  },
  stack: {
    layers: "Layers",
    size: "Offset",
    angle: "Direction",
    rotation: "Twist",
    opacity: "Opacity",
    color: "Tint",
  },
};

export const STYLE_COLOR_PRESETS = [
  "#ffffff",
  "#f5f5f7",
  "#e8e8ed",
  "#c8c8d0",
  "#8a8a96",
  "#3a3a44",
  "#1a1a22",
  "#0a0a0a",
  "#ff6432",
  "#ff0065",
  "#7b2eff",
  "#1982c4",
  "#3fc95d",
  "#ffca3a",
  "#ee4b86",
  "#45bee8",
];

/** Maps 0–100 size to a multiplier (0.35 … 1.85), with 50 → 1. */
export function sizeFactor(size: number): number {
  return 0.35 + clamp01(size / 100) * 1.5;
}

/** Maps 0–100 opacity to 0–1. */
export function opacityFactor(opacity: number): number {
  return clamp01(opacity / 100);
}

function clamp01(v: number) {
  return Math.min(1, Math.max(0, v));
}

/** Parse #rgb / #rrggbb / #rrggbbaa into channels. */
export function parseColor(input: string): {
  r: number;
  g: number;
  b: number;
  a: number;
} {
  const raw = input.trim();
  const hex = raw.startsWith("#") ? raw.slice(1) : raw;
  if (/^[0-9a-fA-F]{3}$/.test(hex)) {
    return {
      r: parseInt(hex[0] + hex[0], 16),
      g: parseInt(hex[1] + hex[1], 16),
      b: parseInt(hex[2] + hex[2], 16),
      a: 1,
    };
  }
  if (/^[0-9a-fA-F]{6}$/.test(hex)) {
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: 1,
    };
  }
  if (/^[0-9a-fA-F]{8}$/.test(hex)) {
    return {
      r: parseInt(hex.slice(0, 2), 16),
      g: parseInt(hex.slice(2, 4), 16),
      b: parseInt(hex.slice(4, 6), 16),
      a: parseInt(hex.slice(6, 8), 16) / 255,
    };
  }
  const rgb = raw.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i,
  );
  if (rgb) {
    return {
      r: Number(rgb[1]),
      g: Number(rgb[2]),
      b: Number(rgb[3]),
      a: rgb[4] !== undefined ? Number(rgb[4]) : 1,
    };
  }
  return { r: 255, g: 255, b: 255, a: 1 };
}

/** Apply an absolute alpha (0–1) to any CSS color, returning rgba(). */
export function withAlpha(color: string, alpha: number): string {
  const { r, g, b } = parseColor(color);
  const a = clamp01(alpha);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a.toFixed(3)})`;
}

/** Mix a color toward white by `amount` (0 = original, 1 = white). */
export function lighten(color: string, amount: number): string {
  const { r, g, b } = parseColor(color);
  const t = clamp01(amount);
  return `rgb(${Math.round(r + (255 - r) * t)}, ${Math.round(g + (255 - g) * t)}, ${Math.round(b + (255 - b) * t)})`;
}

/** Multiply the color's existing alpha by a factor. */
export function scaleAlpha(color: string, factor: number): string {
  const { r, g, b, a } = parseColor(color);
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${(a * clamp01(factor)).toFixed(3)})`;
}

export function cloneStyleDefaults(): Record<MockupStyle, StyleTuning> {
  const out = {} as Record<MockupStyle, StyleTuning>;
  for (const key of Object.keys(STYLE_DEFAULTS) as MockupStyle[]) {
    out[key] = { ...STYLE_DEFAULTS[key] };
  }
  return out;
}

/** True when tuning differs from that style's defaults. */
export function isStyleTuningDirty(
  style: MockupStyle,
  tuning: StyleTuning,
): boolean {
  const d = STYLE_DEFAULTS[style];
  return (
    tuning.size !== d.size ||
    tuning.opacity !== d.opacity ||
    tuning.gap !== d.gap ||
    tuning.weight !== d.weight ||
    tuning.layers !== d.layers ||
    tuning.angle !== d.angle ||
    tuning.rotation !== d.rotation ||
    tuning.color.toLowerCase() !== d.color.toLowerCase()
  );
}
