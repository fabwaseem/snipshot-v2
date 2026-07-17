import { useRef, useState } from "react";
import { useEditorStore } from "@/stores/editor";
import { uid } from "@/lib/utils";
import type { Annotation } from "@/types";

interface AnnotationLayerProps {
  /** Native frame size in output pixels. */
  width: number;
  height: number;
}

type Corner = "nw" | "ne" | "sw" | "se";

type Gesture =
  | { kind: "draw" }
  | { kind: "move"; id: string; start: Point; orig: Annotation }
  | { kind: "resize"; id: string; corner: Corner; orig: Annotation }
  | { kind: "point"; id: string; index: 0 | 1; orig: Annotation };

interface Point {
  x: number;
  y: number;
}

const MIN_SIZE = 8;
const ACCENT = "#ff8a4c";

/**
 * Interactive annotation overlay rendered as SVG + HTML on top of the frame.
 * All coordinates are in native output pixels; the parent frame is scaled
 * with a CSS transform so everything (including hit testing via bounding
 * rect math) stays resolution-independent.
 */
export function AnnotationLayer({ width, height }: AnnotationLayerProps) {
  const activeTool = useEditorStore((s) => s.activeTool);
  const annotations = useEditorStore((s) => s.annotations);
  const selectedId = useEditorStore((s) => s.selectedId);
  const strokeColor = useEditorStore((s) => s.strokeColor);
  const strokeWidth = useEditorStore((s) => s.strokeWidth);
  const fontSize = useEditorStore((s) => s.fontSize);
  const fontStyle = useEditorStore((s) => s.fontStyle);
  const addAnnotation = useEditorStore((s) => s.addAnnotation);
  const updateAnnotation = useEditorStore((s) => s.updateAnnotation);
  const removeSelected = useEditorStore((s) => s.removeSelected);
  const setSelectedId = useEditorStore((s) => s.setSelectedId);

  const rootRef = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const drawStart = useRef<Point | null>(null);
  const [draft, setDraft] = useState<Annotation | null>(null);
  /** Live patch applied to the gesture's annotation, committed on release. */
  const [override, setOverride] = useState<Partial<Annotation> | null>(null);
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(
    null,
  );

  function toLocal(e: React.PointerEvent): Point {
    const rect = rootRef.current!.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * width,
      y: ((e.clientY - rect.top) / rect.height) * height,
    };
  }

  function beginTextEdit(id: string, value: string) {
    setSelectedId(id);
    setEditing({ id, value });
  }

  function commitTextEdit() {
    if (!editing) return;
    if (editing.value.trim()) {
      updateAnnotation(editing.id, { text: editing.value });
    } else {
      setSelectedId(editing.id);
      removeSelected();
    }
    setEditing(null);
  }

  function capture(e: React.PointerEvent) {
    rootRef.current?.setPointerCapture(e.pointerId);
  }

  // ---- root gestures: draw new annotations / clear selection ----

  function onRootPointerDown(e: React.PointerEvent) {
    if (e.button !== 0) return;
    if (editing) {
      commitTextEdit();
      return;
    }
    if (activeTool === "select") {
      setSelectedId(null);
      return;
    }
    const pos = toLocal(e);
    if (activeTool === "text") {
      const id = uid();
      addAnnotation({
        id,
        type: "text",
        x: pos.x,
        y: pos.y,
        width: Math.max(240, fontSize * 8),
        height: fontSize * 1.4,
        stroke: strokeColor,
        strokeWidth: 0,
        fill: strokeColor,
        text: "",
        fontSize,
        fontStyle,
      });
      beginTextEdit(id, "");
      return;
    }
    drawStart.current = pos;
    gesture.current = { kind: "draw" };
    capture(e);
    setDraft({
      id: "draft",
      type: activeTool,
      x: pos.x,
      y: pos.y,
      width: 0,
      height: 0,
      stroke: strokeColor,
      strokeWidth,
      points: [pos.x, pos.y, pos.x, pos.y],
      dimOpacity: 0.65,
    });
  }

  function onRootPointerMove(e: React.PointerEvent) {
    const g = gesture.current;
    if (!g) return;
    const pos = toLocal(e);

    if (g.kind === "draw") {
      const start = drawStart.current;
      if (!start || !draft) return;
      setDraft({
        ...draft,
        x: Math.min(start.x, pos.x),
        y: Math.min(start.y, pos.y),
        width: Math.abs(pos.x - start.x),
        height: Math.abs(pos.y - start.y),
        points: [start.x, start.y, pos.x, pos.y],
      });
      return;
    }

    if (g.kind === "move") {
      const dx = pos.x - g.start.x;
      const dy = pos.y - g.start.y;
      if (g.orig.points) {
        setOverride({
          points: g.orig.points.map((v, i) => (i % 2 === 0 ? v + dx : v + dy)),
        });
      } else {
        setOverride({ x: g.orig.x + dx, y: g.orig.y + dy });
      }
      return;
    }

    if (g.kind === "resize") {
      const o = g.orig;
      let x1 = o.x;
      let y1 = o.y;
      let x2 = o.x + o.width;
      let y2 = o.y + o.height;
      if (g.corner.includes("w")) x1 = Math.min(pos.x, x2 - MIN_SIZE);
      if (g.corner.includes("e")) x2 = Math.max(pos.x, x1 + MIN_SIZE);
      if (g.corner.includes("n")) y1 = Math.min(pos.y, y2 - MIN_SIZE);
      if (g.corner.includes("s")) y2 = Math.max(pos.y, y1 + MIN_SIZE);
      const patch: Partial<Annotation> = {
        x: x1,
        y: y1,
        width: x2 - x1,
        height: y2 - y1,
      };
      // Text scales its font with the vertical stretch, like a transformer.
      if (o.type === "text" && o.height > 0) {
        patch.fontSize = Math.max(
          8,
          Math.round((o.fontSize || 24) * ((y2 - y1) / o.height)),
        );
      }
      setOverride(patch);
      return;
    }

    // endpoint drag for lines/arrows
    const pts = [...(g.orig.points ?? [0, 0, 0, 0])];
    pts[g.index * 2] = pos.x;
    pts[g.index * 2 + 1] = pos.y;
    setOverride({ points: pts });
  }

  function onRootPointerUp() {
    const g = gesture.current;
    gesture.current = null;

    if (g?.kind === "draw") {
      const start = drawStart.current;
      drawStart.current = null;
      if (draft && start) {
        const tooSmall =
          draft.width < 3 &&
          draft.height < 3 &&
          draft.type !== "line" &&
          draft.type !== "arrow";
        if (!tooSmall) addAnnotation({ ...draft, id: uid() });
      }
      setDraft(null);
      return;
    }

    if (g && override) updateAnnotation(g.id, override);
    setOverride(null);
  }

  // ---- shape gestures: select / move / resize ----

  function startMove(e: React.PointerEvent, a: Annotation) {
    if (activeTool !== "select" || e.button !== 0) return;
    e.stopPropagation();
    if (editing) {
      commitTextEdit();
      return;
    }
    setSelectedId(a.id);
    gesture.current = { kind: "move", id: a.id, start: toLocal(e), orig: a };
    capture(e);
  }

  function startResize(e: React.PointerEvent, a: Annotation, corner: Corner) {
    if (e.button !== 0) return;
    e.stopPropagation();
    gesture.current = { kind: "resize", id: a.id, corner, orig: a };
    capture(e);
  }

  function startPoint(e: React.PointerEvent, a: Annotation, index: 0 | 1) {
    if (e.button !== 0) return;
    e.stopPropagation();
    setSelectedId(a.id);
    gesture.current = { kind: "point", id: a.id, index, orig: a };
    capture(e);
  }

  const activeId =
    gesture.current && gesture.current.kind !== "draw"
      ? gesture.current.id
      : null;
  const merged = annotations.map((a) =>
    a.id === activeId && override ? { ...a, ...override } : a,
  );
  const all = draft ? [...merged, draft] : merged;
  const editingAnn = editing
    ? merged.find((a) => a.id === editing.id)
    : undefined;
  const handleR = Math.max(5, Math.min(width, height) * 0.007);

  return (
    <div
      ref={rootRef}
      style={{
        position: "absolute",
        inset: 0,
        cursor: activeTool !== "select" ? "crosshair" : undefined,
        touchAction: "none",
        // Let shapes (and other layers) receive clicks in select mode;
        // individual annotations still set pointer-events: auto.
        pointerEvents: activeTool === "select" ? "none" : "auto",
      }}
      onPointerDown={onRootPointerDown}
      onPointerMove={onRootPointerMove}
      onPointerUp={onRootPointerUp}
    >
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${width} ${height}`}
        style={{ position: "absolute", inset: 0, display: "block", overflow: "visible" }}
      >
        {all.map((a) => (
          <AnnotationShape
            key={a.id}
            a={a}
            canvasW={width}
            canvasH={height}
            interactive={activeTool === "select" && a.id !== "draft"}
            onPointerDown={(e) => startMove(e, a)}
          />
        ))}

        {/* selection chrome (excluded from exports) */}
        {activeTool === "select" &&
          !editing &&
          merged
            .filter((a) => a.id === selectedId)
            .map((a) =>
              a.type === "line" || a.type === "arrow" ? (
                <g key="sel" data-noexport="true">
                  {([0, 1] as const).map((i) => (
                    <circle
                      key={i}
                      cx={(a.points ?? [])[i * 2]}
                      cy={(a.points ?? [])[i * 2 + 1]}
                      r={handleR}
                      fill="#ffffff"
                      stroke="rgba(0,0,0,0.4)"
                      style={{ cursor: "move" }}
                      onPointerDown={(e) => startPoint(e, a, i)}
                    />
                  ))}
                </g>
              ) : (
                <g key="sel" data-noexport="true">
                  <rect
                    x={a.x}
                    y={a.y}
                    width={a.width}
                    height={a.height}
                    fill="none"
                    stroke={ACCENT}
                    strokeWidth={1.5}
                    strokeDasharray="5 4"
                    vectorEffect="non-scaling-stroke"
                    pointerEvents="none"
                  />
                  {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                    <rect
                      key={corner}
                      x={(corner.includes("w") ? a.x : a.x + a.width) - handleR}
                      y={(corner.includes("n") ? a.y : a.y + a.height) - handleR}
                      width={handleR * 2}
                      height={handleR * 2}
                      rx={handleR * 0.4}
                      fill="#ffffff"
                      stroke="rgba(0,0,0,0.4)"
                      style={{
                        cursor:
                          corner === "nw" || corner === "se"
                            ? "nwse-resize"
                            : "nesw-resize",
                      }}
                      onPointerDown={(e) => startResize(e, a, corner)}
                    />
                  ))}
                </g>
              ),
            )}
      </svg>

      {/* text annotations live in HTML for real wrapping + inline editing */}
      {all
        .filter((a) => a.type === "text" && a.id !== editing?.id)
        .map((a) => (
          <div
            key={a.id}
            onPointerDown={(e) => startMove(e, a)}
            onDoubleClick={() => beginTextEdit(a.id, a.text ?? "")}
            style={{
              position: "absolute",
              left: a.x,
              top: a.y,
              width: a.width,
              color: a.fill || a.stroke,
              fontSize: a.fontSize || 24,
              lineHeight: 1.2,
              fontFamily: "Instrument Sans, sans-serif",
              fontWeight: a.fontStyle?.includes("bold") ? 700 : 400,
              fontStyle: a.fontStyle?.includes("italic") ? "italic" : "normal",
              opacity: a.opacity ?? 1,
              whiteSpace: "pre-wrap",
              wordBreak: "break-word",
              textShadow: "0 1px 4px rgba(0,0,0,0.4)",
              cursor: activeTool === "select" ? "move" : undefined,
              userSelect: "none",
            }}
          >
            {a.text || ""}
          </div>
        ))}

      {editing && editingAnn && (
        <textarea
          autoFocus
          data-noexport="true"
          value={editing.value}
          placeholder="Type…"
          onChange={(e) => setEditing({ ...editing, value: e.target.value })}
          onBlur={commitTextEdit}
          onPointerDown={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if ((e.key === "Enter" && !e.shiftKey) || e.key === "Escape") {
              e.preventDefault();
              commitTextEdit();
            }
            e.stopPropagation();
          }}
          className="resize-none overflow-hidden bg-transparent outline-none"
          style={{
            position: "absolute",
            left: editingAnn.x,
            top: editingAnn.y,
            width: Math.max(120, editingAnn.width || 240),
            minHeight: (editingAnn.fontSize || 24) * 1.4,
            color: editingAnn.fill || editingAnn.stroke,
            fontSize: editingAnn.fontSize || 24,
            lineHeight: 1.2,
            fontFamily: "Instrument Sans, sans-serif",
            fontWeight: editingAnn.fontStyle?.includes("bold") ? 700 : 400,
            fontStyle: editingAnn.fontStyle?.includes("italic")
              ? "italic"
              : "normal",
            caretColor: ACCENT,
            textShadow: "0 1px 4px rgba(0,0,0,0.4)",
          }}
        />
      )}
    </div>
  );
}

function AnnotationShape({
  a,
  canvasW,
  canvasH,
  interactive,
  onPointerDown,
}: {
  a: Annotation;
  canvasW: number;
  canvasH: number;
  interactive: boolean;
  onPointerDown: (e: React.PointerEvent) => void;
}) {
  const common = {
    opacity: a.opacity ?? 1,
    style: interactive ? ({ cursor: "move" } as const) : undefined,
    pointerEvents: interactive ? ("auto" as const) : ("none" as const),
    onPointerDown: interactive ? onPointerDown : undefined,
  };

  if (a.type === "spotlight") {
    const hole = `M${a.x} ${a.y}h${a.width}v${a.height}h${-a.width}Z`;
    return (
      <g opacity={common.opacity}>
        <path
          d={`M0 0H${canvasW}V${canvasH}H0Z ${hole}`}
          fill={`rgba(0,0,0,${a.dimOpacity ?? 0.65})`}
          fillRule="evenodd"
          pointerEvents="none"
        />
        <rect
          x={a.x}
          y={a.y}
          width={a.width}
          height={a.height}
          fill="rgba(0,0,0,0)"
          stroke={a.stroke}
          strokeWidth={a.strokeWidth}
          style={common.style}
          pointerEvents={common.pointerEvents}
          onPointerDown={common.onPointerDown}
        />
      </g>
    );
  }

  if (a.type === "rectangle") {
    return (
      <rect
        x={a.x}
        y={a.y}
        width={a.width}
        height={a.height}
        rx={a.borderRadius ?? 0}
        stroke={a.stroke}
        strokeWidth={a.strokeWidth}
        fill={a.fillColor ?? "rgba(0,0,0,0)"}
        {...common}
      />
    );
  }

  if (a.type === "ellipse") {
    return (
      <ellipse
        cx={a.x + a.width / 2}
        cy={a.y + a.height / 2}
        rx={Math.abs(a.width / 2)}
        ry={Math.abs(a.height / 2)}
        stroke={a.stroke}
        strokeWidth={a.strokeWidth}
        fill={a.fillColor ?? "rgba(0,0,0,0)"}
        {...common}
      />
    );
  }

  if ((a.type === "arrow" || a.type === "line") && a.points) {
    const [x1, y1, x2, y2] = a.points;
    const hit = Math.max(16, a.strokeWidth * 3);
    let head: React.ReactNode = null;
    if (a.type === "arrow") {
      // Konva-style arrowhead: a filled triangle at the end of the line.
      const angle = Math.atan2(y2 - y1, x2 - x1);
      const len = 12 + a.strokeWidth;
      const spread = Math.PI / 7;
      const p1 = `${x2 - len * Math.cos(angle - spread)},${y2 - len * Math.sin(angle - spread)}`;
      const p2 = `${x2 - len * Math.cos(angle + spread)},${y2 - len * Math.sin(angle + spread)}`;
      head = (
        <polygon
          points={`${x2},${y2} ${p1} ${p2}`}
          fill={a.stroke}
          pointerEvents="none"
        />
      );
    }
    return (
      <g opacity={common.opacity}>
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={a.stroke}
          strokeWidth={a.strokeWidth}
          strokeLinecap="round"
          pointerEvents="none"
        />
        {head}
        {/* fat invisible hit area for easy grabbing */}
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke="rgba(0,0,0,0)"
          strokeWidth={hit}
          strokeLinecap="round"
          data-noexport="true"
          style={common.style}
          pointerEvents={common.pointerEvents}
          onPointerDown={common.onPointerDown}
        />
      </g>
    );
  }

  return null;
}
