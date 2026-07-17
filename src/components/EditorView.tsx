import { useRef } from "react";
import type Konva from "konva";
import { AnnotationToolbar } from "@/components/AnnotationToolbar";
import { EditorCanvas } from "@/components/EditorCanvas";
import { ExportToolbar } from "@/components/ExportToolbar";
import { useAppStore } from "@/stores/app";

export function EditorView() {
  const screenshot = useAppStore((s) => s.screenshot);
  const stageRef = useRef<Konva.Stage | null>(null);

  if (!screenshot) return null;

  return (
    <div className="flex h-full flex-col gap-2 p-3 pt-2">
      <ExportToolbar stageRef={stageRef} />
      <AnnotationToolbar />
      <div className="glass min-h-0 flex-1 overflow-hidden p-1">
        <EditorCanvas screenshot={screenshot} stageRef={stageRef} />
      </div>
    </div>
  );
}
