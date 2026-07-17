import type { CSSProperties } from "react";
import type {
  WatermarkConfig,
  WatermarkLayout,
  WatermarkPosition,
  WatermarkStyleKind,
  WatermarkTheme,
} from "@/types";

export const DEFAULT_WATERMARK: WatermarkConfig = {
  layout: "none",
  text: "Watermark",
  image: null,
  style: "default",
  theme: "light",
  position: "bottom-right",
  size: 80,
  inset: 5,
};

export const WATERMARK_LAYOUTS: {
  id: WatermarkLayout;
  label: string;
}[] = [
  { id: "none", label: "None" },
  { id: "inline", label: "Inline" },
  { id: "stack", label: "Stack" },
  { id: "mark", label: "Mark" },
];

export const WATERMARK_STYLES: {
  id: WatermarkStyleKind;
  label: string;
}[] = [
  { id: "default", label: "Default" },
  { id: "shadow", label: "Shadow" },
  { id: "glass", label: "Glass" },
  { id: "badge", label: "Badge" },
];

export const WATERMARK_POSITIONS: WatermarkPosition[] = [
  "top-left",
  "top-center",
  "top-right",
  "middle-left",
  "middle-center",
  "middle-right",
  "bottom-left",
  "bottom-center",
  "bottom-right",
];

export function isWatermarkActive(w: WatermarkConfig): boolean {
  if (w.layout === "none") return false;
  if (w.layout === "mark") return !!w.image;
  return !!(w.text.trim() || w.image);
}

/** Pixel inset from frame edges. */
export function watermarkInsetPx(
  inset: number,
  frameW: number,
  frameH: number,
): number {
  const base = Math.min(frameW, frameH);
  return Math.max(4, (Math.min(40, Math.max(0, inset)) / 40) * base * 0.1);
}

/** Font / mark scale in frame pixels. */
export function watermarkFontSize(
  size: number,
  frameW: number,
  frameH: number,
): number {
  const base = Math.min(frameW, frameH);
  const t = Math.min(120, Math.max(20, size)) / 100;
  return Math.max(10, Math.min(72, base * 0.018 * t * 2.2));
}

export function watermarkPositionStyle(
  position: WatermarkPosition,
  pad: number,
): CSSProperties {
  const mid = "50%" as const;
  switch (position) {
    case "top-left":
      return { top: pad, left: pad };
    case "top-center":
      return { top: pad, left: mid, transform: "translateX(-50%)" };
    case "top-right":
      return { top: pad, right: pad };
    case "middle-left":
      return { top: mid, left: pad, transform: "translateY(-50%)" };
    case "middle-center":
      return { top: mid, left: mid, transform: "translate(-50%, -50%)" };
    case "middle-right":
      return { top: mid, right: pad, transform: "translateY(-50%)" };
    case "bottom-left":
      return { bottom: pad, left: pad };
    case "bottom-center":
      return { bottom: pad, left: mid, transform: "translateX(-50%)" };
    case "bottom-right":
    default:
      return { bottom: pad, right: pad };
  }
}

export function watermarkThemeColors(theme: WatermarkTheme): {
  fg: string;
  muted: string;
  glassBg: string;
  badgeBg: string;
  badgeFg: string;
} {
  if (theme === "dark") {
    return {
      fg: "rgba(20,20,24,0.92)",
      muted: "rgba(20,20,24,0.55)",
      glassBg: "rgba(255,255,255,0.55)",
      badgeBg: "rgba(20,20,24,0.88)",
      badgeFg: "rgba(255,255,255,0.95)",
    };
  }
  return {
    fg: "rgba(255,255,255,0.92)",
    muted: "rgba(255,255,255,0.7)",
    glassBg: "rgba(0,0,0,0.28)",
    badgeBg: "rgba(255,255,255,0.92)",
    badgeFg: "rgba(20,20,24,0.92)",
  };
}
