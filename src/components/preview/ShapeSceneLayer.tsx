import type { CSSProperties } from "react";
import {
  shapeAsset,
  type ShapePackId,
  type ShapePlacement,
  SHAPE_LAYOUTS,
} from "@/lib/shape-scenes";

/**
 * Intrinsic shape size as a fraction of the mockup's shorter side.
 * Layout `scale` values multiply on top of this — keeps accents smaller
 * than the screenshot instead of mockup-sized.
 */
const SHAPE_BASE_RATIO = 0.38;

function placementStyle(
  p: ShapePlacement,
  boxW: number,
  boxH: number,
  /** Override base width in px; defaults to mockup-relative size. */
  baseWidthPx?: number,
): CSSProperties {
  const minSide = Math.min(boxW, boxH);
  const em = Math.max(6, minSide * 0.035);
  const blur = p.blurEm > 0 ? `blur(${(p.blurEm * em).toFixed(2)}px)` : undefined;
  const rotate = p.rotate ?? 0;
  const width = baseWidthPx ?? Math.round(minSide * SHAPE_BASE_RATIO);

  return {
    position: "absolute",
    top: p.top,
    left: p.left,
    right: p.right,
    bottom: p.bottom,
    width,
    height: "auto",
    maxWidth: "none",
    pointerEvents: "none",
    zIndex: p.zIndex,
    filter: blur,
    transform: `scale(${p.scale}) translateX(${p.tx}%) translateY(${p.ty}%) rotate(${rotate}deg)`,
    transformOrigin: "center center",
    willChange: "transform, filter",
  };
}

interface ShapeSceneObjectsProps {
  pack: ShapePackId;
  layoutIndex: number;
  /** Mockup box size — drives shape base size + blur. */
  width: number;
  height: number;
}

/**
 * Shape images only — parent must be the mockup box with `isolation: isolate`
 * so negative z-index sits behind the mockup (z-index 1) but above the frame bg.
 */
export function ShapeSceneObjects({
  pack,
  layoutIndex,
  width,
  height,
}: ShapeSceneObjectsProps) {
  const layout =
    SHAPE_LAYOUTS[
      ((layoutIndex % SHAPE_LAYOUTS.length) + SHAPE_LAYOUTS.length) %
        SHAPE_LAYOUTS.length
    ] ?? SHAPE_LAYOUTS[0];

  return (
    <>
      {layout.map((p, i) => (
        <img
          key={`${p.id}-${i}`}
          src={shapeAsset(pack, p.id, "full")}
          alt=""
          draggable={false}
          aria-hidden
          style={placementStyle(p, width, height)}
        />
      ))}
    </>
  );
}

/** Compact layout preview for the shapes carousel. */
export function ShapeLayoutPreview({
  pack,
  layout,
  className,
}: {
  pack: ShapePackId;
  layout: ShapePlacement[];
  className?: string;
}) {
  // Preview card is small; use % of card so thumbs stay proportional.
  const previewBasePct = 36;

  return (
    <div
      className={className}
      style={{
        position: "relative",
        width: "100%",
        height: "100%",
        overflow: "hidden",
        isolation: "isolate",
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "28%",
          top: "22%",
          width: "44%",
          height: "56%",
          borderRadius: 4,
          background: "linear-gradient(145deg, #d8dce8, #9aa3b5)",
          zIndex: 1,
          boxShadow: "0 4px 12px rgba(0,0,0,0.35)",
        }}
      />
      {layout.map((p, i) => (
        <img
          key={`${p.id}-${i}`}
          src={shapeAsset(pack, p.id, "w200")}
          alt=""
          draggable={false}
          style={{
            ...placementStyle(p, 100, 100),
            width: `${previewBasePct}%`,
          }}
        />
      ))}
    </div>
  );
}
