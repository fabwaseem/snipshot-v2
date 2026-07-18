import { useEffect, useRef, useState } from "react";
import {
  ArrowClockwise,
  ArrowCounterClockwise,
  ArrowsInSimple,
  ArrowsOutSimple,
  ArrowUUpLeft,
} from "@phosphor-icons/react";
import { PhIcon } from "@/components/ui/icon";
import { SurpriseMeButton } from "@/components/SurpriseMeButton";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";

interface EditorTopBarProps {
  previewMode: boolean;
  onPreviewModeChange: (v: boolean) => void;
  onStartOver: () => void;
}

const barShell = "panel relative flex items-center gap-1.5 p-1.5";

const iconBtn =
  "group flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-fg)] disabled:pointer-events-none disabled:opacity-35";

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
    document.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointerDown, true);
    };
  }, [confirming]);

  if (previewMode) {
    return (
      <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex justify-center px-3">
        <button
          type="button"
          onClick={() => onPreviewModeChange(false)}
          className={cn(
            "pointer-events-auto group",
            barShell,
            "gap-2 px-3.5 py-2 text-[13px] font-semibold tracking-tight text-[var(--color-fg)] transition-colors hover:bg-[var(--color-surface-2)]",
          )}
        >
          <PhIcon icon={ArrowsInSimple} size={18} />
          Exit Preview
        </button>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-30 flex items-start justify-center gap-2 px-3">
      <div
        ref={panelRef}
        className={cn(
          "pointer-events-auto overflow-hidden transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
          confirming
            ? "panel w-[min(100%,280px)] p-5"
            : barShell,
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
                className="h-9 flex-1 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[12px] font-medium text-[var(--color-fg)] transition-colors hover:border-[var(--color-border-strong)]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirming(false);
                  onStartOver();
                }}
                className="h-9 flex-1 rounded-[10px] bg-[var(--color-accent)] text-[12px] font-semibold text-[var(--color-accent-ink)] transition-all hover:brightness-110"
              >
                Start Over
              </button>
            </div>
          </div>
        ) : (
          <>
            <SurpriseMeButton />

            <div className="mx-0.5 h-7 w-px shrink-0 bg-[var(--color-border)]" />

            <button
              type="button"
              title="Undo (Ctrl+Z)"
              disabled={!canUndo}
              onClick={undo}
              className={iconBtn}
            >
              <PhIcon icon={ArrowCounterClockwise} size={18} />
            </button>
            <button
              type="button"
              title="Redo (Ctrl+Shift+Z)"
              disabled={!canRedo}
              onClick={redo}
              className={iconBtn}
            >
              <PhIcon icon={ArrowClockwise} size={18} />
            </button>

            <button
              type="button"
              title="Preview"
              onClick={() => onPreviewModeChange(true)}
              className={iconBtn}
            >
              <PhIcon icon={ArrowsOutSimple} size={18} />
            </button>

            <button
              type="button"
              title="Start over"
              onClick={() => setConfirming(true)}
              className={cn(
                iconBtn,
                "hover:border-[var(--color-danger)]/40 hover:text-[var(--color-danger)]",
              )}
            >
              <PhIcon icon={ArrowUUpLeft} size={18} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
