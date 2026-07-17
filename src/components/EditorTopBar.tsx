import { useEffect, useRef, useState } from "react";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowsInSimple,
  ArrowsOutSimple,
  ChatCircleDots,
  Gauge,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { PhIcon } from "@/components/ui/icon";
import { SurpriseMeButton } from "@/components/SurpriseMeButton";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";

interface EditorTopBarProps {
  previewMode: boolean;
  onPreviewModeChange: (v: boolean) => void;
  onStartOver: () => void;
}

export function EditorTopBar({
  previewMode,
  onPreviewModeChange,
  onStartOver,
}: EditorTopBarProps) {
  const undo = useEditorStore((s) => s.undo);
  const redo = useEditorStore((s) => s.redo);
  const canUndo = useEditorStore((s) => s.canUndo);
  const canRedo = useEditorStore((s) => s.canRedo);
  const [confirming, setConfirming] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!confirming) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setConfirming(false);
    }
    function onPointerDown(e: PointerEvent) {
      const el = panelRef.current;
      if (el && !el.contains(e.target as Node)) setConfirming(false);
    }
    window.addEventListener("keydown", onKey);
    // Capture so we close before other UI handles the click.
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [confirming]);

  // Immersive preview: only the exit control.
  if (previewMode) {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex justify-center px-2">
        <button
          type="button"
          onClick={() => onPreviewModeChange(false)}
          className="pointer-events-auto panel flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-medium text-[var(--color-fg)] transition-colors hover:bg-[var(--color-surface-2)]"
        >
          <PhIcon icon={ArrowsInSimple} size={14} />
          Exit Preview
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-2 z-30 flex items-start justify-center gap-2 px-2">
      <div
        ref={panelRef}
        className={cn(
          "pointer-events-auto panel overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          confirming
            ? "w-[min(100%,280px)] rounded-[20px] p-5 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.75)]"
            : "flex h-9 w-auto items-center gap-0.5 rounded-full px-1",
        )}
      >
        {confirming ? (
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="space-y-1">
              <div className="text-[15px] font-semibold tracking-tight text-[var(--color-fg)]">
                Start Over?
              </div>
              <div className="text-[12px] text-[var(--color-muted)]">
                Your current progress will be lost.
              </div>
            </div>
            <div className="flex w-full gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirming(false)}
                className="h-8 flex-1 rounded-full bg-[var(--color-surface-2)] text-[12px] font-medium text-[var(--color-fg)] transition-colors hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onStartOver();
                }}
                className="h-8 flex-1 rounded-full bg-[var(--color-fg)] text-[12px] font-semibold text-[var(--color-bg)] transition-opacity hover:opacity-90"
              >
                Start Over
              </button>
            </div>
          </div>
        ) : (
          <>
            <Button
              variant="ghost"
              size="icon-sm"
              icon={ArrowCounterClockwise}
              disabled={!canUndo}
              title="Undo (Ctrl+Z)"
              onClick={undo}
              className="rounded-full"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              icon={ArrowClockwise}
              disabled={!canRedo}
              title="Redo (Ctrl+Shift+Z)"
              onClick={redo}
              className="rounded-full"
            />

            <button
              type="button"
              onClick={() => setConfirming(true)}
              className="mx-0.5 h-7 rounded-full bg-[var(--color-surface-2)] px-3 text-[12px] font-medium text-[var(--color-fg)] transition-colors hover:bg-white/10"
            >
              Start Over
            </button>

            <Button
              variant="ghost"
              size="icon-sm"
              icon={ArrowsOutSimple}
              title="Preview"
              onClick={() => onPreviewModeChange(true)}
              className="rounded-full"
            />
            <Button
              variant="ghost"
              size="icon-sm"
              icon={ChatCircleDots}
              title="Feedback"
              className="rounded-full"
              disabled
            />
            <Button
              variant="ghost"
              size="icon-sm"
              icon={Gauge}
              title="Coming soon"
              className="rounded-full"
              disabled
            />
          </>
        )}
      </div>

      {!confirming && (
        <div className="pointer-events-auto">
          <SurpriseMeButton />
        </div>
      )}
    </div>
  );
}
