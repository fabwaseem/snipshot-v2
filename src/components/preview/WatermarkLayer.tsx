import type { CSSProperties } from "react";
import {
  isWatermarkActive,
  watermarkFontSize,
  watermarkInsetPx,
  watermarkPositionStyle,
  watermarkThemeColors,
} from "@/lib/watermark";
import type { WatermarkConfig } from "@/types";

interface WatermarkLayerProps {
  watermark: WatermarkConfig;
  frameWidth: number;
  frameHeight: number;
}

/**
 * Renders the configurable frame watermark (text / image / both) with
 * style, theme, size, inset, and corner/edge placement.
 */
export function WatermarkLayer({
  watermark,
  frameWidth,
  frameHeight,
}: WatermarkLayerProps) {
  if (!isWatermarkActive(watermark)) return null;

  const pad = watermarkInsetPx(watermark.inset, frameWidth, frameHeight);
  const fontSize = watermarkFontSize(watermark.size, frameWidth, frameHeight);
  const markSize = fontSize * (watermark.layout === "mark" ? 1.6 : 1.35);
  const colors = watermarkThemeColors(watermark.theme);
  const text = watermark.text.trim();
  const showImage = !!watermark.image;
  const showText =
    !!text && (watermark.layout === "inline" || watermark.layout === "stack");

  if (watermark.layout === "mark" && !showImage) return null;
  if (!showImage && !showText) return null;

  const isStack = watermark.layout === "stack";
  const isMark = watermark.layout === "mark";
  const theme = watermark.theme;

  const shell: CSSProperties = {
    position: "absolute",
    zIndex: 30,
    display: "flex",
    flexDirection: isStack ? "column" : "row",
    alignItems: "center",
    gap: isStack ? fontSize * 0.28 : fontSize * 0.4,
    pointerEvents: "none",
    maxWidth: frameWidth * 0.55,
    ...watermarkPositionStyle(watermark.position, pad),
  };

  if (watermark.style === "glass") {
    Object.assign(shell, {
      padding: `${fontSize * 0.35}px ${fontSize * 0.55}px`,
      borderRadius: fontSize * 0.55,
      background: colors.glassBg,
      backdropFilter: "blur(10px)",
      WebkitBackdropFilter: "blur(10px)",
      boxShadow: "0 2px 12px rgba(0,0,0,0.18)",
    });
  } else if (watermark.style === "badge") {
    Object.assign(shell, {
      padding: `${fontSize * 0.32}px ${fontSize * 0.6}px`,
      borderRadius: 999,
      background: colors.badgeBg,
      boxShadow: "0 2px 10px rgba(0,0,0,0.22)",
    });
  }

  const fg = watermark.style === "badge" ? colors.badgeFg : colors.fg;

  const textShadow =
    watermark.style === "shadow"
      ? theme === "dark"
        ? "0 1px 2px rgba(255,255,255,0.35), 0 2px 8px rgba(0,0,0,0.25)"
        : "0 1px 3px rgba(0,0,0,0.55), 0 4px 14px rgba(0,0,0,0.35)"
      : watermark.style === "default"
        ? theme === "dark"
          ? "0 1px 2px rgba(255,255,255,0.2)"
          : "0 1px 4px rgba(0,0,0,0.4)"
        : undefined;

  return (
    <div style={shell}>
      {showImage && (
        <img
          src={watermark.image!}
          alt=""
          draggable={false}
          style={{
            width: markSize,
            height: markSize,
            objectFit: "contain",
            borderRadius: isMark ? fontSize * 0.25 : fontSize * 0.2,
            flexShrink: 0,
            filter:
              watermark.style === "shadow"
                ? "drop-shadow(0 2px 4px rgba(0,0,0,0.4))"
                : undefined,
          }}
        />
      )}
      {showText && (
        <span
          style={{
            fontSize,
            fontWeight: 560,
            letterSpacing: "0.01em",
            color: fg,
            textShadow,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            maxWidth: frameWidth * 0.42,
            lineHeight: 1.15,
          }}
        >
          {text}
        </span>
      )}
    </div>
  );
}
