import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CustomDimensions, OutputRatio } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function dataUrlFromCapture(data: string) {
  // Overlay previews are JPEG (fast encode); final captures are PNG.
  const mime = data.startsWith("/9j/") ? "image/jpeg" : "image/png";
  return `data:${mime};base64,${data}`;
}

export function parseRatio(ratio: OutputRatio): number | null {
  if (ratio === "auto") return null;
  const [w, h] = ratio.split(":").map(Number);
  return w / h;
}

export function calculateOutputDimensions(
  screenshotWidth: number,
  screenshotHeight: number,
  _padding: number,
  outputRatio: OutputRatio,
  customDimensions: CustomDimensions | null = null,
): { totalWidth: number; totalHeight: number } {
  if (customDimensions) {
    return {
      totalWidth: customDimensions.width,
      totalHeight: customDimensions.height,
    };
  }

  const targetRatio = parseRatio(outputRatio);
  if (targetRatio === null) {
    return { totalWidth: screenshotWidth, totalHeight: screenshotHeight };
  }

  const screenshotAspect = screenshotWidth / screenshotHeight;
  if (targetRatio > screenshotAspect) {
    return {
      totalWidth: Math.round(screenshotHeight * targetRatio),
      totalHeight: screenshotHeight,
    };
  }
  return {
    totalWidth: screenshotWidth,
    totalHeight: Math.round(screenshotWidth / targetRatio),
  };
}

export function uid(prefix = "ann") {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
