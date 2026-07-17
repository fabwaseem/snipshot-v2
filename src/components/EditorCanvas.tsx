import { useEffect, useMemo, useRef, useState } from "react";
import { Stage, Layer, Image as KonvaImage, Rect, Ellipse, Arrow, Line, Text, Transformer } from "react-konva";
import type Konva from "konva";
import { useEditorStore } from "@/stores/editor";
import { calculateOutputDimensions, dataUrlFromCapture, uid } from "@/lib/utils";
import type { Annotation, CaptureResult } from "@/types";

interface EditorCanvasProps {
  screenshot: CaptureResult;
  stageRef: React.RefObject<Konva.Stage | null>;
}

function useHtmlImage(src: string) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    const image = new window.Image();
    image.onload = () => setImg(image);
    image.src = src;
  }, [src]);
  return img;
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
  const addAnnotation = useEditorStore((s) => s.addAnnotation);
  const updateAnnotation = useEditorStore((s) => s.updateAnnotation);
  const setSelectedId = useEditorStore((s) => s.setSelectedId);

  const containerRef = useRef<HTMLDivElement>(null);
  const trRef = useRef<Konva.Transformer>(null);
  const [viewport, setViewport] = useState({ w: 800, h: 600 });
  const [draft, setDraft] = useState<Annotation | null>(null);
  const drawing = useRef<{ x: number; y: number } | null>(null);

  const image = useHtmlImage(dataUrlFromCapture(screenshot.data));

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
    (viewport.w - 48) / totalWidth,
    (viewport.h - 48) / totalHeight,
    1,
  );

  useEffect(() => {
    const stage = stageRef.current;
    const tr = trRef.current;
    if (!stage || !tr) return;
    const node = selectedId ? stage.findOne(`#${selectedId}`) : null;
    if (node) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, annotations, stageRef]);

  function toStage(e: Konva.KonvaEventObject<MouseEvent>) {
    const stage = e.target.getStage();
    const pos = stage?.getPointerPosition();
    if (!pos) return null;
    return { x: pos.x / scale, y: pos.y / scale };
  }

  function onMouseDown(e: Konva.KonvaEventObject<MouseEvent>) {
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
      const text = window.prompt("Text", "Label");
      if (text) {
        addAnnotation({
          id: uid(),
          type: "text",
          x: pos.x,
          y: pos.y,
          width: 200,
          height: fontSize + 8,
          stroke: strokeColor,
          strokeWidth: 0,
          fill: strokeColor,
          text,
          fontSize,
        });
      }
      drawing.current = null;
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
    if (draft.width < 3 && draft.height < 3 && draft.type !== "line" && draft.type !== "arrow") {
      drawing.current = null;
      setDraft(null);
      return;
    }
    addAnnotation({ ...draft, id: uid() });
    drawing.current = null;
    setDraft(null);
  }

  const allAnns = draft ? [...annotations, draft] : annotations;

  return (
    <div ref={containerRef} className="relative flex h-full w-full items-center justify-center overflow-hidden">
      <Stage
        ref={stageRef}
        width={totalWidth * scale}
        height={totalHeight * scale}
        scaleX={scale}
        scaleY={scale}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
      >
        <Layer>
          <Rect
            name="bg"
            x={0}
            y={0}
            width={totalWidth}
            height={totalHeight}
            fill={backgroundColor}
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
              listening={false}
            />
          )}
          {allAnns.map((a) => (
            <AnnotationNode
              key={a.id}
              annotation={a}
              canvasW={totalWidth}
              canvasH={totalHeight}
              selected={a.id === selectedId}
              onSelect={() => setSelectedId(a.id)}
              onChange={(patch) => updateAnnotation(a.id, patch)}
            />
          ))}
          <Transformer
            ref={trRef}
            rotateEnabled={false}
            boundBoxFunc={(oldBox, newBox) => {
              if (newBox.width < 8 || newBox.height < 8) return oldBox;
              return newBox;
            }}
          />
        </Layer>
      </Stage>
    </div>
  );
}

function AnnotationNode({
  annotation: a,
  canvasW,
  canvasH,
  selected,
  onSelect,
  onChange,
}: {
  annotation: Annotation;
  canvasW: number;
  canvasH: number;
  selected: boolean;
  onSelect: () => void;
  onChange: (p: Partial<Annotation>) => void;
}) {
  const common = {
    id: a.id,
    onClick: onSelect,
    onTap: onSelect,
    draggable: selected,
    onDragEnd: (e: Konva.KonvaEventObject<DragEvent>) => {
      onChange({ x: e.target.x(), y: e.target.y() });
    },
  };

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
        fillEnabled={false}
        onDragEnd={(e) => {
          onChange({
            x: e.target.x() - a.width / 2,
            y: e.target.y() - a.height / 2,
          });
        }}
      />
    );
  }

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
        x={0}
        y={0}
        draggable={false}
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
        x={0}
        y={0}
        draggable={false}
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
        width={a.width}
      />
    );
  }

  return null;
}
