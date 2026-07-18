import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CustomDimensions, OutputRatio } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatBytes(n?: number | null) {
  if (n == null || Number.isNaN(n)) return "—";
  const abs = Math.abs(n);
  if (abs < 1024) return `${Math.round(n)} B`;
  if (abs < 1024 ** 2) return `${(n / 1024).toFixed(1)} KB`;
  if (abs < 1024 ** 3) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  return `${(n / 1024 ** 3).toFixed(2)} GB`;
}

export function formatSpeed(bytesPerSec?: number | null) {
  if (bytesPerSec == null || bytesPerSec <= 0) return "";
  return `${formatBytes(bytesPerSec)}/s`;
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
  padding: number,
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

  // Fit the screenshot plus padding inside the target ratio.
  const minWidth = screenshotWidth + padding * 2;
  const minHeight = screenshotHeight + padding * 2;
  const minAspect = minWidth / minHeight;

  if (targetRatio > minAspect) {
    return {
      totalWidth: Math.round(minHeight * targetRatio),
      totalHeight: minHeight,
    };
  }
  return {
    totalWidth: minWidth,
    totalHeight: Math.round(minWidth / targetRatio),
  };
}

export function uid(prefix = "ann") {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}
