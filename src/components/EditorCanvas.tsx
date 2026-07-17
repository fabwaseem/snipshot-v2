import { useEffect, useMemo, useRef, useState } from "react";
import {
  Stage,
  Layer,
  Image as KonvaImage,
  Rect,
  Ellipse,
  Arrow,
  Line,
  Text,
  Transformer,
} from "react-konva";
import type Konva from "konva";
import { useEditorStore } from "@/stores/editor";
import {
  calculateOutputDimensions,
  dataUrlFromCapture,
  uid,
} from "@/lib/utils";
import {
  detectBackgroundType,
  gradientPoints,
  imageUrlFromBackground,
  konvaColorStops,
  parseLinearGradient,
} from "@/lib/background";
import { cn } from "@/lib/utils";
import type { Annotation, CaptureResult } from "@/types";

interface EditorCanvasProps {
  screenshot: CaptureResult;
  stageRef: React.RefObject<Konva.Stage | null>;
}

function useHtmlImage(src: string | null, crossOrigin?: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!src) {
      setImg(null);
      return;
    }
    const image = new window.Image();
    if (crossOrigin) image.crossOrigin = crossOrigin;
    image.onload = () => setImg(image);
    image.src = src;
  }, [src, crossOrigin]);
  return img;
}

/** Background rect/image for the canvas, supporting all background types. */
function CanvasBackground({
  background,
  width,
  height,
}: {
  background: string;
  width: number;
  height: number;
}) {
  const type = detectBackgroundType(background);
  const bgImage = useHtmlImage(
    type === "image" ? imageUrlFromBackground(background) : null,
    "anonymous",
  );

  if (type === "transparent") return null;

  if (type === "gradient") {
    const parsed = parseLinearGradient(background);
    if (parsed) {
      const { start, end } = gradientPoints(parsed.angleDeg, width, height);
      return (
        <Rect
          name="bg"
          x={0}
          y={0}
          width={width}
          height={height}
          fillLinearGradientStartPoint={start}
          fillLinearGradientEndPoint={end}
          fillLinearGradientColorStops={konvaColorStops(parsed)}
        />
      );
    }
    return <Rect name="bg" x={0} y={0} width={width} height={height} fill="#12151c" />;
  }

  if (type === "image") {
    if (!bgImage) {
      return <Rect name="bg" x={0} y={0} width={width} height={height} fill="#12151c" />;
    }
    // Cover fit: crop the source so it fills the canvas without distortion.
    const canvasAspect = width / height;
    const imgAspect = bgImage.width / bgImage.height;
    let cropW = bgImage.width;
    let cropH = bgImage.height;
    if (imgAspect > canvasAspect) {
      cropW = bgImage.height * canvasAspect;
    } else {
      cropH = bgImage.width / canvasAspect;
    }
    return (
      <KonvaImage
        name="bg"
        image={bgImage}
        x={0}
        y={0}
        width={width}
        height={height}
        crop={{
          x: (bgImage.width - cropW) / 2,
          y: (bgImage.height - cropH) / 2,
          width: cropW,
          height: cropH,
        }}
        listening={true}
      />
    );
  }

  return <Rect name="bg" x={0} y={0} width={width} height={height} fill={background} />;
}

export function EditorCanvas({ screenshot, stageRef }: EditorCanvasProps) {
  const padding = useEditorStore((s) => s.padding);
  const cornerRadius = useEditorStore((s) => s.cornerRadius);
  const shadowSize = useEditorStore((s) => s.shadowSize);
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);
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

  const containerRef = useRef<HTMLDivElement>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [viewport, setViewport] = useState({ w: 800, h: 600 });
  const [draft, setDraft] = useState<Annotation | null>(null);
  const [editing, setEditing] = useState<{ id: string; value: string } | null>(null);
  const drawing = useRef<{ x: number; y: number } | null>(null);

  const image = useHtmlImage(dataUrlFromCapture(screenshot.data));
  const isTransparent = backgroundColor === "transparent";

  const { totalWidth, totalHeight } = useMemo(
    () =>
      calculateOutputDimensions(
        screenshot.width,
        screenshot.height,
        padding,
        outputRatio,
        customDimensions,
      ),
    [screenshot, padding, outputRatio, customDimensions],
  );

  const innerW = Math.max(1, totalWidth - padding * 2);
  const innerH = Math.max(1, totalHeight - padding * 2);
  const imgScale = Math.min(innerW / screenshot.width, innerH / screenshot.height);
  const drawW = screenshot.width * imgScale;
  const drawH = screenshot.height * imgScale;
  const imgX = padding + (innerW - drawW) / 2;
  const imgY = padding + (innerH - drawH) / 2;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setViewport({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    setViewport({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const scale = Math.min(
    (viewport.w - 56) / totalWidth,
    (viewport.h - 56) / totalHeight,
    1,
  );

  useEffect(() => {
    const stage = stageRef.current;
    const tr = trRef.current;
    if (!stage || !tr) return;
    const node = selectedId && !editing ? stage.findOne(`#${selectedId}`) : null;
    if (node) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, annotations, stageRef, editing]);

  function toStage(e: Konva.KonvaEventObject<MouseEvent>) {
    const stage = e.target.getStage();
    const pos = stage?.getPointerPosition();
    if (!pos) return null;
    return { x: pos.x / scale, y: pos.y / scale };
  }

  function beginTextEdit(id: string, value: string) {
    setSelectedId(id);
    setEditing({ id, value });
  }

  function commitTextEdit() {
    if (!editing) return;
    const value = editing.value.trim();
    if (value) {
      updateAnnotation(editing.id, { text: editing.value });
    } else {
      setSelectedId(editing.id);
      removeSelected();
    }
    setEditing(null);
  }

  function onMouseDown(e: Konva.KonvaEventObject<MouseEvent>) {
    if (editing) {
      commitTextEdit();
      return;
    }
    if (activeTool === "select") {
      if (e.target === e.target.getStage() || e.target.name() === "bg") {
        setSelectedId(null);
      }
      return;
    }
    const pos = toStage(e);
    if (!pos) return;
    drawing.current = pos;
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
      drawing.current = null;
      beginTextEdit(id, "");
      return;
    }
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

  function onMouseMove(e: Konva.KonvaEventObject<MouseEvent>) {
    if (!drawing.current || !draft) return;
    const pos = toStage(e);
    if (!pos) return;
    const x = Math.min(drawing.current.x, pos.x);
    const y = Math.min(drawing.current.y, pos.y);
    const width = Math.abs(pos.x - drawing.current.x);
    const height = Math.abs(pos.y - drawing.current.y);
    setDraft({
      ...draft,
      x,
      y,
      width,
      height,
      points: [drawing.current.x, drawing.current.y, pos.x, pos.y],
    });
  }

  function onMouseUp() {
    if (!draft || !drawing.current) {
      drawing.current = null;
      setDraft(null);
      return;
    }
    if (
      draft.width < 3 &&
      draft.height < 3 &&
      draft.type !== "line" &&
      draft.type !== "arrow"
    ) {
      drawing.current = null;
      setDraft(null);
      return;
    }
    addAnnotation({ ...draft, id: uid() });
    drawing.current = null;
    setDraft(null);
  }

  const allAnns = draft ? [...annotations, draft] : annotations;
  const editingAnn = editing ? annotations.find((a) => a.id === editing.id) : null;

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full items-center justify-center overflow-hidden"
    >
      <div
        className={cn(
          "relative rounded-md shadow-[0_18px_60px_-18px_rgba(0,0,0,0.8)]",
          isTransparent && "checkerboard",
        )}
      >
        <Stage
          ref={stageRef}
          width={Math.max(1, totalWidth * scale)}
          height={Math.max(1, totalHeight * scale)}
          scaleX={scale}
          scaleY={scale}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          className={activeTool !== "select" ? "cursor-crosshair" : undefined}
        >
          <Layer>
            <CanvasBackground
              background={backgroundColor}
              width={totalWidth}
              height={totalHeight}
            />
            {image && (
              <KonvaImage
                image={image}
                x={imgX}
                y={imgY}
                width={drawW}
                height={drawH}
                cornerRadius={cornerRadius}
                shadowBlur={shadowSize}
                shadowColor="rgba(0,0,0,0.55)"
                shadowOffsetY={shadowSize * 0.25}
                shadowEnabled={shadowSize > 0}
                listening={false}
              />
            )}
            {allAnns.map((a) => (
              <AnnotationNode
                key={a.id}
                annotation={a}
                canvasW={totalWidth}
                canvasH={totalHeight}
                hidden={editing?.id === a.id}
                selected={a.id === selectedId}
                onSelect={() => setSelectedId(a.id)}
                onEdit={
                  a.type === "text"
                    ? () => beginTextEdit(a.id, a.text ?? "")
                    : undefined
                }
                onChange={(patch) => updateAnnotation(a.id, patch)}
              />
            ))}
            <Transformer
              ref={trRef}
              rotateEnabled={false}
              anchorFill="#ffffff"
              anchorStroke="rgba(0,0,0,0.4)"
              anchorCornerRadius={4}
              anchorSize={9}
              borderStroke="#ff8a4c"
              borderDash={[4, 4]}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 8 || newBox.height < 8) return oldBox;
                return newBox;
              }}
            />
          </Layer>
        </Stage>

        {editing && editingAnn && (
          <textarea
            autoFocus
            value={editing.value}
            placeholder="Type…"
            onChange={(e) => setEditing({ ...editing, value: e.target.value })}
            onBlur={commitTextEdit}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                commitTextEdit();
              }
              if (e.key === "Escape") {
                e.preventDefault();
                commitTextEdit();
              }
              e.stopPropagation();
            }}
            className="absolute z-10 resize-none overflow-hidden bg-transparent outline-none"
            style={{
              left: editingAnn.x * scale,
              top: editingAnn.y * scale,
              width: Math.max(120, (editingAnn.width || 240) * scale),
              minHeight: (editingAnn.fontSize || 24) * 1.4 * scale,
              color: editingAnn.fill || editingAnn.stroke,
              fontSize: (editingAnn.fontSize || 24) * scale,
              lineHeight: 1.2,
              fontFamily: "var(--font-sans)",
              fontWeight: editingAnn.fontStyle?.includes("bold") ? 700 : 400,
              fontStyle: editingAnn.fontStyle?.includes("italic")
                ? "italic"
                : "normal",
              caretColor: "#ff8a4c",
              textShadow: "0 1px 4px rgba(0,0,0,0.4)",
            }}
          />
        )}
      </div>
    </div>
  );
}

function AnnotationNode({
  annotation: a,
  canvasW,
  canvasH,
  selected,
  hidden,
  onSelect,
  onEdit,
  onChange,
}: {
  annotation: Annotation;
  canvasW: number;
  canvasH: number;
  selected: boolean;
  hidden?: boolean;
  onSelect: () => void;
  onEdit?: () => void;
  onChange: (p: Partial<Annotation>) => void;
}) {
  const common = {
    id: a.id,
    onClick: onSelect,
    onTap: onSelect,
    draggable: selected,
    opacity: a.opacity ?? 1,
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      onChange({ x: e.target.x(), y: e.target.y() });
    },
  };

  if (hidden) return null;

  if (a.type === "spotlight") {
    return (
      <>
        <Rect
          x={0}
          y={0}
          width={canvasW}
          height={canvasH}
          fill={`rgba(0,0,0,${a.dimOpacity ?? 0.65})`}
          listening={false}
        />
        <Rect
          {...common}
          x={a.x}
          y={a.y}
          width={a.width}
          height={a.height}
          fill="black"
          globalCompositeOperation="destination-out"
          listening={false}
        />
        <Rect
          {...common}
          x={a.x}
          y={a.y}
          width={a.width}
          height={a.height}
          stroke={a.stroke}
          strokeWidth={a.strokeWidth}
          fillEnabled={false}
          onTransformEnd={(e) => {
            const node = e.target;
            const scaleX = node.scaleX();
            const scaleY = node.scaleY();
            node.scaleX(1);
            node.scaleY(1);
            onChange({
              x: node.x(),
              y: node.y(),
              width: Math.max(8, node.width() * scaleX),
              height: Math.max(8, node.height() * scaleY),
            });
          }}
        />
      </>
    );
  }

  if (a.type === "rectangle") {
    return (
      <Rect
        {...common}
        x={a.x}
        y={a.y}
        width={a.width}
        height={a.height}
        stroke={a.stroke}
        strokeWidth={a.strokeWidth}
        cornerRadius={a.borderRadius ?? 0}
        fill={a.fillColor}
        fillEnabled={!!a.fillColor}
        onTransformEnd={(e) => {
          const node = e.target;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            x: node.x(),
            y: node.y(),
            width: Math.max(8, node.width() * scaleX),
            height: Math.max(8, node.height() * scaleY),
          });
        }}
      />
    );
  }

  if (a.type === "ellipse") {
    return (
      <Ellipse
        {...common}
        x={a.x + a.width / 2}
        y={a.y + a.height / 2}
        radiusX={Math.abs(a.width / 2)}
        radiusY={Math.abs(a.height / 2)}
        stroke={a.stroke}
        strokeWidth={a.strokeWidth}
        fill={a.fillColor}
        fillEnabled={!!a.fillColor}
        onDragEnd={(e) => {
          onChange({
            x: e.target.x() - a.width / 2,
            y: e.target.y() - a.height / 2,
          });
        }}
        onTransformEnd={(e) => {
          const node = e.target;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            x: node.x() - (Math.abs(a.width / 2) * scaleX),
            y: node.y() - (Math.abs(a.height / 2) * scaleY),
            width: Math.max(8, a.width * scaleX),
            height: Math.max(8, a.height * scaleY),
          });
        }}
      />
    );
  }

  // Dragging a line/arrow moves the node's x/y; bake that offset back into
  // the points so the annotation data stays position-relative to the canvas.
  const dragPoints = (e: Konva.KonvaEventObject<DragEvent>) => {
    const node = e.target;
    const dx = node.x();
    const dy = node.y();
    node.x(0);
    node.y(0);
    onChange({
      points: (a.points ?? []).map((v, i) => (i % 2 === 0 ? v + dx : v + dy)),
    });
  };

  if (a.type === "arrow" && a.points) {
    return (
      <Arrow
        {...common}
        points={a.points}
        stroke={a.stroke}
        strokeWidth={a.strokeWidth}
        fill={a.stroke}
        pointerLength={12}
        pointerWidth={12}
        lineCap="round"
        x={0}
        y={0}
        hitStrokeWidth={Math.max(16, a.strokeWidth * 3)}
        onDragEnd={dragPoints}
      />
    );
  }

  if (a.type === "line" && a.points) {
    return (
      <Line
        {...common}
        points={a.points}
        stroke={a.stroke}
        strokeWidth={a.strokeWidth}
        lineCap="round"
        x={0}
        y={0}
        hitStrokeWidth={Math.max(16, a.strokeWidth * 3)}
        onDragEnd={dragPoints}
      />
    );
  }

  if (a.type === "text") {
    return (
      <Text
        {...common}
        x={a.x}
        y={a.y}
        text={a.text || ""}
        fontSize={a.fontSize || 24}
        fill={a.fill || a.stroke}
        fontStyle={a.fontStyle || "normal"}
        fontFamily="Outfit, sans-serif"
        width={a.width}
        onDblClick={onEdit}
        onDblTap={onEdit}
        onTransformEnd={(e) => {
          const node = e.target;
          const scaleX = node.scaleX();
          const scaleY = node.scaleY();
          node.scaleX(1);
          node.scaleY(1);
          onChange({
            x: node.x(),
            y: node.y(),
            width: Math.max(24, a.width * scaleX),
            fontSize: Math.max(8, (a.fontSize || 24) * scaleY),
          });
        }}
      />
    );
  }

  return null;
}
