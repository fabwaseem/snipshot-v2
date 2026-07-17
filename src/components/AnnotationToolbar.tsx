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
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useEditorStore } from "@/stores/editor";
import type { EditorTool } from "@/types";
import { cn } from "@/lib/utils";

const tools: { id: EditorTool; icon: typeof Square; label: string }[] = [
  { id: "select", icon: MousePointer2, label: "Select" },
  { id: "rectangle", icon: Square, label: "Rectangle" },
  { id: "ellipse", icon: Circle, label: "Ellipse" },
  { id: "arrow", icon: ArrowUpRight, label: "Arrow" },
  { id: "line", icon: Minus, label: "Line" },
  { id: "text", icon: Type, label: "Text" },
  { id: "spotlight", icon: Focus, label: "Spotlight" },
];

const COLORS = ["#ff8a4c", "#ffffff", "#ff6b7a", "#5ef0b0", "#5b9cff", "#f5d76e", "#111111"];

export function AnnotationToolbar() {
  const activeTool = useEditorStore((s) => s.activeTool);
  const setActiveTool = useEditorStore((s) => s.setActiveTool);
  const strokeColor = useEditorStore((s) => s.strokeColor);
  const setStrokeColor = useEditorStore((s) => s.setStrokeColor);
  const strokeWidth = useEditorStore((s) => s.strokeWidth);
  const setStrokeWidth = useEditorStore((s) => s.setStrokeWidth);
  const removeSelected = useEditorStore((s) => s.removeSelected);
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);

  return (
    <div className="glass flex flex-wrap items-center gap-1.5 px-2 py-1.5">
      {tools.map((t) => {
        const Icon = t.icon;
        return (
          <Button
            key={t.id}
            variant={activeTool === t.id ? "default" : "ghost"}
            size="icon"
            title={t.label}
            onClick={() => setActiveTool(t.id)}
          >
            <Icon className="h-4 w-4" />
          </Button>
        );
      })}

      <div className="mx-1 h-6 w-px bg-[var(--color-border)]" />

      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          title={c}
          onClick={() => setStrokeColor(c)}
          className={cn(
            "h-5 w-5 rounded-full border border-white/20",
            strokeColor === c && "ring-2 ring-[var(--color-accent)] ring-offset-1 ring-offset-[var(--color-bg)]",
          )}
          style={{ background: c }}
        />
      ))}

      <div className="mx-1 h-6 w-px bg-[var(--color-border)]" />

      <label className="flex items-center gap-2 px-1 text-[10px] text-[var(--color-muted)]">
        Width
        <input
          type="range"
          min={1}
          max={12}
          value={strokeWidth}
          onChange={(e) => setStrokeWidth(Number(e.target.value))}
          className="w-16 accent-[var(--color-accent)]"
        />
      </label>

      <div className="mx-1 h-6 w-px bg-[var(--color-border)]" />

      <Button variant="ghost" size="icon" title="Undo" onClick={undo}>
        <Undo2 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" title="Redo" onClick={redo}>
        <Redo2 className="h-4 w-4" />
      </Button>
      <Button variant="ghost" size="icon" title="Delete" onClick={removeSelected}>
        <Trash2 className="h-4 w-4" />
      </Button>
    </div>
  );
}
