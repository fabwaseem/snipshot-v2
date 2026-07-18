import {
  Cursor,
  Rectangle,
  Circle,
  ArrowUpRight,
  LineSegment,
  TextT,
  Crosshair,
  Trash,
  ArrowCounterClockwise,
  ArrowClockwise,
  TextB,
  TextItalic,
  Eraser,
  PaintBucket,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { type PhIconComponent } from "@/components/ui/icon";
import { ToggleGroup } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { Divider } from "@/components/ui/section";
import { useEditorStore } from "@/stores/editor";
import type { EditorTool } from "@/types";
import { cn } from "@/lib/utils";

const tools: { id: EditorTool; icon: PhIconComponent; label: string; key: string }[] = [
  { id: "select", icon: Cursor, label: "Select", key: "V" },
  { id: "rectangle", icon: Rectangle, label: "Rectangle", key: "R" },
  { id: "ellipse", icon: Circle, label: "Ellipse", key: "E" },
  { id: "arrow", icon: ArrowUpRight, label: "Arrow", key: "A" },
  { id: "line", icon: LineSegment, label: "Line", key: "L" },
  { id: "text", icon: TextT, label: "Text", key: "T" },
  { id: "spotlight", icon: Crosshair, label: "Spotlight", key: "S" },
];

const COLORS = [
  "#e8a04a",
  "#e85d6a",
  "#e8d04a",
  "#4ad4a0",
  "#4a9ae8",
  "#b06ae8",
  "#ffffff",
  "#111111",
];

export function AnnotationToolbar() {
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const strokeColor = useEditorStore((s) => s.strokeColor);
  const setStrokeColor = useEditorStore((s) => s.setStrokeColor);
  const strokeWidth = useEditorStore((s) => s.strokeWidth);
  const setStrokeWidth = useEditorStore((s) => s.setStrokeWidth);
  const fontSize = useEditorStore((s) => s.fontSize);
  const setFontSize = useEditorStore((s) => s.setFontSize);
  const fontStyle = useEditorStore((s) => s.fontStyle);
  const setFontStyle = useEditorStore((s) => s.setFontStyle);
  const annotations = useEditorStore((s) => s.annotations);
  const selectedId = useEditorStore((s) => s.selectedId);
  const updateAnnotation = useEditorStore((s) => s.updateAnnotation);
  const removeSelected = useEditorStore((s) => s.removeSelected);
  const clearAnnotations = useEditorStore((s) => s.clearAnnotations);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);

  const selected = selectedId
    ? annotations.find((a) => a.id === selectedId)
    : undefined;
  const isText = selected?.type === "text" || activeTool === "text";
  const isShape =
    selected?.type === "rectangle" || selected?.type === "ellipse";

  function pickColor(c: string) {
    setStrokeColor(c);
    if (selected) {
      updateAnnotation(selected.id, {
        stroke: c,
        ...(selected.type === "text" ? { fill: c } : {}),
      });
    }
  }

  function pickFontStyle(style: "bold" | "italic") {
    const parts = new Set(fontStyle === "normal" ? [] : fontStyle.split(" "));
    if (parts.has(style)) parts.delete(style);
    else parts.add(style);
    const next = (
      parts.size === 0
        ? "normal"
        : ["bold", "italic"].filter((p) => parts.has(p)).join(" ")
    ) as "normal" | "bold" | "italic" | "bold italic";
    setFontStyle(next);
    if (selected?.type === "text") {
      updateAnnotation(selected.id, { fontStyle: next });
    }
  }

  return (
    <div className="panel flex flex-wrap items-center gap-1.5 p-1.5">
      <ToggleGroup
        value={activeTool}
        onChange={setActiveTool}
        options={tools.map((t) => ({
          id: t.id,
          icon: t.icon,
          title: `${t.label} (${t.key})`,
        }))}
      />

      <Divider className="mx-0.5 h-6 w-px self-center" />

      <div className="flex items-center gap-1">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            onClick={() => pickColor(c)}
            className={cn(
              "h-5 w-5 rounded-[6px] border border-white/20 transition-transform hover:scale-110",
              strokeColor === c &&
                "ring-1 ring-[var(--color-accent)] ring-offset-1 ring-offset-[var(--color-bg)]",
            )}
            style={{ background: c }}
          />
        ))}
        <label
          className="relative h-5 w-5 cursor-pointer overflow-hidden rounded-[6px] border border-white/20"
          title="Custom color"
          style={{
            background:
              "conic-gradient(#e85d6a, #e8d04a, #4ad4a0, #4a9ae8, #b06ae8, #e85d6a)",
          }}
        >
          <input
            type="color"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            value={strokeColor.startsWith("#") ? strokeColor : "#e8a04a"}
            onChange={(e) => pickColor(e.target.value)}
          />
        </label>
      </div>

      <Divider className="mx-0.5 h-6 w-px self-center" />

      <div className="w-24">
        <Slider
          compact
          label="Stroke"
          value={strokeWidth}
          min={1}
          max={16}
          onChange={(w) => {
            setStrokeWidth(w);
            if (selected && selected.type !== "text") {
              updateAnnotation(selected.id, { strokeWidth: w });
            }
          }}
        />
      </div>

      {isText && (
        <>
          <Divider className="mx-0.5 h-6 w-px self-center" />
          <label className="flex items-center gap-1 text-[10px] text-[var(--color-muted)]">
            Aa
            <input
              type="number"
              min={8}
              max={200}
              value={selected?.type === "text" ? (selected.fontSize ?? fontSize) : fontSize}
              onChange={(e) => {
                const size = Number(e.target.value);
                setFontSize(size);
                if (selected?.type === "text") {
                  updateAnnotation(selected.id, { fontSize: size });
                }
              }}
              className="no-spin inset h-7 w-11 rounded-[8px] px-1 text-center font-mono text-[11px] outline-none"
            />
          </label>
          <Button
            variant="ghost"
            size="icon-sm"
            title="Bold"
            icon={TextB}
            iconActive={fontStyle.includes("bold")}
            onClick={() => pickFontStyle("bold")}
            className={cn(fontStyle.includes("bold") && "border-[var(--color-accent)] text-[var(--color-accent)]")}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            title="Italic"
            icon={TextItalic}
            iconActive={fontStyle.includes("italic")}
            onClick={() => pickFontStyle("italic")}
            className={cn(fontStyle.includes("italic") && "border-[var(--color-accent)] text-[var(--color-accent)]")}
          />
        </>
      )}

      {isShape && selected && (
        <>
          <Divider className="mx-0.5 h-6 w-px self-center" />
          <Button
            variant="ghost"
            size="icon-sm"
            title={selected.fillColor ? "Remove fill" : "Fill"}
            icon={PaintBucket}
            iconActive={!!selected.fillColor}
            onClick={() =>
              updateAnnotation(selected.id, {
                fillColor: selected.fillColor ? undefined : `${strokeColor}55`,
              })
            }
            className={cn(selected.fillColor && "border-[var(--color-accent)] text-[var(--color-accent)]")}
          />
          {selected.type === "rectangle" && (
            <div className="w-20">
              <Slider
                compact
                label="Corner"
                value={selected.borderRadius ?? 0}
                min={0}
                max={60}
                onChange={(v) =>
                  updateAnnotation(selected.id, { borderRadius: v })
                }
              />
            </div>
          )}
        </>
      )}

      {selected && (
        <>
          <Divider className="mx-0.5 h-6 w-px self-center" />
          <div className="w-20">
            <Slider
              compact
              label="Opacity"
              value={Math.round((selected.opacity ?? 1) * 100)}
              min={10}
              max={100}
              unit="%"
              onChange={(v) =>
                updateAnnotation(selected.id, { opacity: v / 100 })
              }
            />
          </div>
        </>
      )}

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="ghost"
          size="icon-sm"
          title="Undo (Ctrl+Z)"
          icon={ArrowCounterClockwise}
          onClick={undo}
          disabled={!canUndo}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          title="Redo (Ctrl+Y)"
          icon={ArrowClockwise}
          onClick={redo}
          disabled={!canRedo}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          title="Delete (Del)"
          icon={Trash}
          onClick={removeSelected}
          disabled={!selected}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          title="Clear all"
          icon={Eraser}
          onClick={clearAnnotations}
          disabled={annotations.length === 0}
        />
      </div>
    </div>
  );
}
