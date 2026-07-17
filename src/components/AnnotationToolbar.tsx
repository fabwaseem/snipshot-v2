import {
  MousePointer2,
  Square,
  Circle,
  ArrowUpRight,
  Minus,
  Type,
  Focus,
  Trash2,
  Undo2,
  Redo2,
  Bold,
  Italic,
  Eraser,
  PaintBucket,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditorStore } from "@/stores/editor";
import type { EditorTool } from "@/types";
import { cn } from "@/lib/utils";

const tools: { id: EditorTool; icon: typeof Square; label: string; key: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select", key: "V" },
  { id: "rectangle", icon: Square, label: "Rectangle", key: "R" },
  { id: "ellipse", icon: Circle, label: "Ellipse", key: "E" },
  { id: "arrow", icon: ArrowUpRight, label: "Arrow", key: "A" },
  { id: "line", icon: Minus, label: "Line", key: "L" },
  { id: "text", icon: Type, label: "Text", key: "T" },
  { id: "spotlight", icon: Focus, label: "Spotlight", key: "S" },
];

const COLORS = [
  "#ff8a4c",
  "#ff6b7a",
  "#f5d76e",
  "#5ef0b0",
  "#5b9cff",
  "#c084fc",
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
  const canUndo = useEditorStore((s) => s.history.length > 0);
  const canRedo = useEditorStore((s) => s.future.length > 0);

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
    if (parts.has(style)) {
      parts.delete(style);
    } else {
      parts.add(style);
    }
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
    <div className="glass flex flex-wrap items-center gap-2 px-2 py-1.5">
      <div className="glass-inset flex gap-0.5 p-0.5">
        {tools.map((t) => {
          const Icon = t.icon;
          const active = activeTool === t.id;
          return (
            <button
              key={t.id}
              type="button"
              title={`${t.label} (${t.key})`}
              onClick={() => setActiveTool(t.id)}
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-[8px] transition-all duration-150",
                active
                  ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-[0_0_18px_rgba(255,138,76,0.35)]"
                  : "text-[var(--color-muted)] hover:bg-white/8 hover:text-[var(--color-fg)]",
              )}
            >
              <Icon className="h-4 w-4" />
            </button>
          );
        })}
      </div>

      <div className="h-6 w-px bg-[var(--color-border)]" />

      <div className="flex items-center gap-1">
        {COLORS.map((c) => (
          <button
            key={c}
            type="button"
            title={c}
            onClick={() => pickColor(c)}
            className={cn(
              "h-5 w-5 rounded-full border border-white/25 transition-transform hover:scale-110",
              strokeColor === c &&
                "ring-2 ring-[var(--color-accent)] ring-offset-1 ring-offset-[#0b0d12]",
            )}
            style={{ background: c }}
          />
        ))}
        <label
          className="relative h-5 w-5 cursor-pointer overflow-hidden rounded-full border border-white/25 transition-transform hover:scale-110"
          title="Custom color"
          style={{
            background:
              "conic-gradient(#ff5962, #ffca3a, #3fc95d, #1982c4, #6a4c93, #ff5962)",
          }}
        >
          <input
            type="color"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            value={strokeColor.startsWith("#") ? strokeColor : "#ff8a4c"}
            onChange={(e) => pickColor(e.target.value)}
          />
        </label>
      </div>

      <div className="h-6 w-px bg-[var(--color-border)]" />

      <label
        className="flex items-center gap-2 px-1 text-[10px] uppercase tracking-wider text-[var(--color-muted)]"
        title="Stroke width"
      >
        Stroke
        <input
          type="range"
          min={1}
          max={16}
          value={strokeWidth}
          onChange={(e) => {
            const w = Number(e.target.value);
            setStrokeWidth(w);
            if (selected && selected.type !== "text") {
              updateAnnotation(selected.id, { strokeWidth: w });
            }
          }}
          className="liquid-range w-20"
          style={{ "--fill": `${((strokeWidth - 1) / 15) * 100}%` } as React.CSSProperties}
        />
        <span className="w-4 font-mono tabular-nums text-[var(--color-fg)]/70">
          {strokeWidth}
        </span>
      </label>

      {isText && (
        <>
          <div className="h-6 w-px bg-[var(--color-border)]" />
          <label
            className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--color-muted)]"
            title="Font size"
          >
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
              className="no-spin glass-chip h-7 w-12 rounded-md px-1.5 text-center font-mono text-[11px] text-[var(--color-fg)] outline-none"
            />
          </label>
          <button
            type="button"
            title="Bold"
            onClick={() => pickFontStyle("bold")}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md transition",
              fontStyle.includes("bold")
                ? "bg-white/12 text-[var(--color-fg)]"
                : "text-[var(--color-muted)] hover:bg-white/8",
            )}
          >
            <Bold className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Italic"
            onClick={() => pickFontStyle("italic")}
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md transition",
              fontStyle.includes("italic")
                ? "bg-white/12 text-[var(--color-fg)]"
                : "text-[var(--color-muted)] hover:bg-white/8",
            )}
          >
            <Italic className="h-3.5 w-3.5" />
          </button>
        </>
      )}

      {isShape && selected && (
        <>
          <div className="h-6 w-px bg-[var(--color-border)]" />
          <button
            type="button"
            title={selected.fillColor ? "Remove fill" : "Fill with stroke color"}
            onClick={() =>
              updateAnnotation(selected.id, {
                fillColor: selected.fillColor ? undefined : `${strokeColor}55`,
              })
            }
            className={cn(
              "flex h-7 w-7 items-center justify-center rounded-md transition",
              selected.fillColor
                ? "bg-white/12 text-[var(--color-fg)]"
                : "text-[var(--color-muted)] hover:bg-white/8",
            )}
          >
            <PaintBucket className="h-3.5 w-3.5" />
          </button>
          {selected.type === "rectangle" && (
            <label
              className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-[var(--color-muted)]"
              title="Corner radius"
            >
              Corner
              <input
                type="range"
                min={0}
                max={60}
                value={selected.borderRadius ?? 0}
                onChange={(e) =>
                  updateAnnotation(selected.id, {
                    borderRadius: Number(e.target.value),
                  })
                }
                className="liquid-range w-16"
                style={
                  {
                    "--fill": `${((selected.borderRadius ?? 0) / 60) * 100}%`,
                  } as React.CSSProperties
                }
              />
            </label>
          )}
        </>
      )}

      {selected && (
        <>
          <div className="h-6 w-px bg-[var(--color-border)]" />
          <label
            className="flex items-center gap-2 text-[10px] uppercase tracking-wider text-[var(--color-muted)]"
            title="Opacity"
          >
            Opacity
            <input
              type="range"
              min={10}
              max={100}
              value={Math.round((selected.opacity ?? 1) * 100)}
              onChange={(e) =>
                updateAnnotation(selected.id, {
                  opacity: Number(e.target.value) / 100,
                })
              }
              className="liquid-range w-16"
              style={
                {
                  "--fill": `${((Math.round((selected.opacity ?? 1) * 100) - 10) / 90) * 100}%`,
                } as React.CSSProperties
              }
            />
          </label>
        </>
      )}

      <div className="ml-auto flex items-center gap-0.5">
        <Button variant="ghost" size="icon" title="Undo (Ctrl+Z)" onClick={undo} disabled={!canUndo}>
          <Undo2 className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" title="Redo (Ctrl+Y)" onClick={redo} disabled={!canRedo}>
          <Redo2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Delete selected (Del)"
          onClick={removeSelected}
          disabled={!selected}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Clear all annotations"
          onClick={clearAnnotations}
          disabled={annotations.length === 0}
        >
          <Eraser className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
