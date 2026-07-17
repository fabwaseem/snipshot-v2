import { useRef } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import {
  SHAPE_BASE_RATIO,
  placementToSceneShape,
  shapeAsset,
  type SceneShape,
  type ShapePackId,
  type ShapePlacement,
} from "@/lib/shape-scenes";
import { useEditorStore } from "@/stores/editor";

const SEL_PAD = 2;
const HANDLE = 9;
const ROT_HANDLE = 10;
const ROT_STEM = 18;
const SCALE_MIN = 0.2;
const SCALE_MAX = 2.2;

type Corner = "nw" | "ne" | "sw" | "se";

type Gesture =
  | {
      kind: "move";
      id: string;
      startX: number;
      startY: number;
      originX: number;
      originY: number;
    }
  | {
      kind: "resize";
      id: string;
      startDist: number;
      originScale: number;
      cx: number;
      cy: number;
    }
  | {
      kind: "rotate";
      id: string;
      startAngle: number;
      originRotate: number;
      cx: number;
      cy: number;
    };

function shapeBaseSize(boxW: number, boxH: number) {
  return Math.round(Math.min(boxW, boxH) * SHAPE_BASE_RATIO);
}

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function angleDeg(cx: number, cy: number, x: number, y: number) {
  return (Math.atan2(y - cy, x - cx) * 180) / Math.PI;
}

function normalizeAngle(deg: number) {
  let a = deg % 360;
  if (a > 180) a -= 360;
  if (a < -180) a += 360;
  return a;
}

function cornerCursor(corner: Corner, rotate: number): string {
  // Approximate resize cursor rotated with the shape.
  const base =
    corner === "nw" || corner === "se" ? 45 : corner === "ne" || corner === "sw" ? -45 : 0;
  const a = ((base + rotate) % 180 + 180) % 180;
  if (a < 22.5 || a >= 157.5) return "ew-resize";
  if (a < 67.5) return "nwse-resize";
  if (a < 112.5) return "ns-resize";
  return "nesw-resize";
}

function SelectionChrome({
  rotate,
  locked,
  onResizeStart,
  onRotateStart,
  onPointerMove,
  onPointerUp,
}: {
  rotate: number;
  locked: boolean;
  onResizeStart: (e: ReactPointerEvent<HTMLElement>, corner: Corner) => void;
  onRotateStart: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerMove: (e: ReactPointerEvent<HTMLElement>) => void;
  onPointerUp: (e: ReactPointerEvent<HTMLElement>) => void;
}) {
  const corners: {
    key: Corner;
    left?: number;
    right?: number;
    top?: number;
    bottom?: number;
  }[] = [
    { key: "nw", left: -HANDLE / 2, top: -HANDLE / 2 },
    { key: "ne", right: -HANDLE / 2, top: -HANDLE / 2 },
    { key: "sw", left: -HANDLE / 2, bottom: -HANDLE / 2 },
    { key: "se", right: -HANDLE / 2, bottom: -HANDLE / 2 },
  ];

  const handleEvents = {
    onPointerMove,
    onPointerUp,
    onPointerCancel: onPointerUp,
  };

  return (
    <div
      data-noexport="true"
      aria-hidden
      style={{
        position: "absolute",
        inset: -SEL_PAD,
        pointerEvents: "none",
        border: locked
          ? "1.5px solid rgba(160,160,170,0.85)"
          : "1.5px solid var(--color-accent)",
        boxShadow: "0 0 0 1px rgba(0,0,0,0.35)",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          border: locked
            ? "1px dashed rgba(255,255,255,0.35)"
            : "1px dashed rgba(255,255,255,0.55)",
          pointerEvents: "none",
        }}
      />

      {!locked && (
        <>
          <div
            style={{
              position: "absolute",
              left: "50%",
              top: -ROT_STEM - ROT_HANDLE / 2,
              width: 1.5,
              height: ROT_STEM,
              marginLeft: -0.75,
              background: "var(--color-accent)",
              pointerEvents: "none",
            }}
          />
          <div
            title="Rotate"
            onPointerDown={onRotateStart}
            {...handleEvents}
            style={{
              position: "absolute",
              left: "50%",
              top: -ROT_STEM - ROT_HANDLE,
              width: ROT_HANDLE,
              height: ROT_HANDLE,
              marginLeft: -ROT_HANDLE / 2,
              borderRadius: "50%",
              background: "#ffffff",
              border: "1.5px solid var(--color-accent)",
              boxShadow: "0 0 0 1px rgba(0,0,0,0.35)",
              cursor: "grab",
              pointerEvents: "auto",
            }}
          />

          {corners.map((c) => (
            <div
              key={c.key}
              title="Resize"
              onPointerDown={(e) => onResizeStart(e, c.key)}
              {...handleEvents}
              style={{
                position: "absolute",
                width: HANDLE,
                height: HANDLE,
                left: c.left,
                right: c.right,
                top: c.top,
                bottom: c.bottom,
                background: "#ffffff",
                border: "1px solid rgba(0,0,0,0.4)",
                borderRadius: 1.5,
                boxShadow: "0 0 0 1.5px var(--color-accent)",
                cursor: cornerCursor(c.key, rotate),
                pointerEvents: "auto",
              }}
            />
          ))}
        </>
      )}
    </div>
  );
}

interface ShapeSceneObjectsProps {
  pack: ShapePackId;
  shapes: SceneShape[];
  width: number;
  height: number;
  interactive?: boolean;
}

/**
 * Shape images around the mockup. When interactive, shapes are selectable
 * and draggable; parent must use `isolation: isolate` for z-index layering.
 */
export function ShapeSceneObjects({
  pack,
  shapes,
  width,
  height,
  interactive = true,
}: ShapeSceneObjectsProps) {
  const selectedShapeId = useEditorStore((s) => s.selectedShapeId);
  const setSelectedShapeId = useEditorStore((s) => s.setSelectedShapeId);
  const updateShape = useEditorStore((s) => s.updateShape);
  const boxRef = useRef<HTMLDivElement>(null);
  const shellRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const gestureRef = useRef<Gesture | null>(null);

  const baseSize = shapeBaseSize(width, height);

  const centerOf = (id: string) => {
    const el = shellRefs.current.get(id);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return { cx: r.left + r.width / 2, cy: r.top + r.height / 2 };
  };

  const endGesture = (el: HTMLElement, pointerId: number) => {
    try {
      el.releasePointerCapture(pointerId);
    } catch {
      /* already released */
    }
    gestureRef.current = null;
  };

  const onMoveStart = (
    e: ReactPointerEvent<HTMLElement>,
    shape: SceneShape,
  ) => {
    if (!interactive) return;
    e.stopPropagation();
    e.preventDefault();
    setSelectedShapeId(shape.id);
    if (shape.locked) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    gestureRef.current = {
      kind: "move",
      id: shape.id,
      startX: e.clientX,
      startY: e.clientY,
      originX: shape.x,
      originY: shape.y,
    };
  };

  const onResizeStart = (
    e: ReactPointerEvent<HTMLElement>,
    shape: SceneShape,
    _corner: Corner,
  ) => {
    if (!interactive || shape.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const c = centerOf(shape.id);
    if (!c) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedShapeId(shape.id);
    const dist = Math.hypot(e.clientX - c.cx, e.clientY - c.cy);
    gestureRef.current = {
      kind: "resize",
      id: shape.id,
      startDist: Math.max(1, dist),
      originScale: shape.scale,
      cx: c.cx,
      cy: c.cy,
    };
  };

  const onRotateStart = (
    e: ReactPointerEvent<HTMLElement>,
    shape: SceneShape,
  ) => {
    if (!interactive || shape.locked) return;
    e.stopPropagation();
    e.preventDefault();
    const c = centerOf(shape.id);
    if (!c) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setSelectedShapeId(shape.id);
    gestureRef.current = {
      kind: "rotate",
      id: shape.id,
      startAngle: angleDeg(c.cx, c.cy, e.clientX, e.clientY),
      originRotate: shape.rotate,
      cx: c.cx,
      cy: c.cy,
    };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const g = gestureRef.current;
    if (!g) return;

    if (g.kind === "move") {
      const box = boxRef.current;
      if (!box) return;
      const rect = box.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      const dx = ((e.clientX - g.startX) / rect.width) * 100;
      const dy = ((e.clientY - g.startY) / rect.height) * 100;
      updateShape(
        g.id,
        { x: g.originX + dx, y: g.originY + dy },
        { coalesceKey: `shape-drag:${g.id}` },
      );
      return;
    }

    if (g.kind === "resize") {
      const dist = Math.hypot(e.clientX - g.cx, e.clientY - g.cy);
      const scale = clamp(
        g.originScale * (dist / g.startDist),
        SCALE_MIN,
        SCALE_MAX,
      );
      updateShape(g.id, { scale }, { coalesceKey: `shape-resize:${g.id}` });
      return;
    }

    if (g.kind === "rotate") {
      const ang = angleDeg(g.cx, g.cy, e.clientX, e.clientY);
      const rotate = Math.round(
        normalizeAngle(g.originRotate + (ang - g.startAngle)),
      );
      updateShape(g.id, { rotate }, { coalesceKey: `shape-rotate:${g.id}` });
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLElement>) => {
    if (gestureRef.current) endGesture(e.currentTarget, e.pointerId);
  };

  return (
    <div
      ref={boxRef}
      aria-hidden={!interactive}
      style={{
        position: "absolute",
        inset: 0,
        overflow: "visible",
        pointerEvents: "none",
      }}
    >
      {shapes.map((shape) => {
        const selected = interactive && selectedShapeId === shape.id;
        const minSide = Math.min(width, height);
        const em = Math.max(6, minSide * 0.035);
        const blur =
          shape.blurEm > 0
            ? `blur(${(shape.blurEm * em).toFixed(2)}px)`
            : undefined;
        const z = selected ? Math.max(shape.zIndex, 1) + 20 : shape.zIndex;

        const shell: CSSProperties = {
          position: "absolute",
          left: `${shape.x}%`,
          top: `${shape.y}%`,
          width: baseSize,
          height: baseSize,
          transform: "translate(-50%, -50%)",
          zIndex: z,
          pointerEvents: "none",
        };

        const visual: CSSProperties = {
          position: "absolute",
          inset: 0,
          transform: `scale(${shape.scale}) rotate(${shape.rotate}deg)`,
          transformOrigin: "center center",
          pointerEvents: "none",
        };

        const img: CSSProperties = {
          display: "block",
          width: "100%",
          height: "100%",
          objectFit: "contain",
          opacity: shape.opacity / 100,
          filter: blur,
          cursor: shape.locked ? "default" : selected ? "grabbing" : "grab",
          pointerEvents: "auto",
          userSelect: "none",
          willChange: "filter, opacity",
        };

        const chromeWrap: CSSProperties = {
          position: "absolute",
          left: "50%",
          top: "50%",
          width: baseSize * shape.scale,
          height: baseSize * shape.scale,
          transform: `translate(-50%, -50%) rotate(${shape.rotate}deg)`,
          pointerEvents: "none",
        };

        return (
          <div
            key={shape.id}
            ref={(el) => {
              if (el) shellRefs.current.set(shape.id, el);
              else shellRefs.current.delete(shape.id);
            }}
            style={shell}
          >
            <div style={visual}>
              <img
                src={shapeAsset(pack, shape.assetId, "full")}
                alt=""
                draggable={false}
                style={img}
                onPointerDown={(e) => onMoveStart(e, shape)}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
              />
            </div>
            {selected && (
              <div style={chromeWrap}>
                <SelectionChrome
                  rotate={shape.rotate}
                  locked={!!shape.locked}
                  onResizeStart={(e, corner) =>
                    onResizeStart(e, shape, corner)
                  }
                  onRotateStart={(e) => onRotateStart(e, shape)}
                  onPointerMove={onPointerMove}
                  onPointerUp={onPointerUp}
                />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** Compact layout preview for the scene tile thumb. */
export function ShapeLayoutPreview({
  pack,
  layout,
  className,
}: {
  pack: ShapePackId;
  layout: ShapePlacement[];
  className?: string;
}) {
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
      {layout.map((p, i) => {
        const s = placementToSceneShape(p, i, "preview");
        return (
          <img
            key={`${p.id}-${i}`}
            src={shapeAsset(pack, p.id, "w200")}
            alt=""
            draggable={false}
            style={{
              position: "absolute",
              left: `${s.x}%`,
              top: `${s.y}%`,
              width: `${previewBasePct}%`,
              height: "auto",
              zIndex: s.zIndex,
              transform: `translate(-50%, -50%) scale(${s.scale}) rotate(${s.rotate}deg)`,
              pointerEvents: "none",
            }}
          />
        );
      })}
    </div>
  );
}
