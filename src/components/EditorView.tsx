import { useCallback, useEffect, useRef, useState } from "react";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { save } from "@tauri-apps/plugin-dialog";
import { readFile } from "@tauri-apps/plugin-fs";
import { FramePreview } from "@/components/preview/FramePreview";
import { ExportToolbar } from "@/components/ExportToolbar";
import { EditorTopBar } from "@/components/EditorTopBar";
import { SidePanel } from "@/components/SidePanel";
import { api } from "@/lib/api";
import { frameToBase64 } from "@/lib/export";
import { captureResultFromBlob } from "@/lib/import-image";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import type { CaptureResult, EditorTool } from "@/types";
import { cn } from "@/lib/utils";

const TOOL_KEYS: Record<string, EditorTool> = {
  v: "select",
  r: "rectangle",
  e: "ellipse",
  a: "arrow",
  l: "line",
  t: "text",
  s: "spotlight",
};

const IMAGE_EXTS = ["png", "jpg", "jpeg", "webp", "gif", "bmp"];

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement
  );
}

export function EditorView() {
  const screenshot = useAppStore((s) => s.screenshot);
  const setScreenshot = useAppStore((s) => s.setScreenshot);
  const setView = useAppStore((s) => s.setView);
  const config = useAppStore((s) => s.config);
  const frameRef = useRef<HTMLDivElement | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  const handleImport = useCallback(
    (shot: CaptureResult) => {
      useEditorStore.getState().resetEditor();
      setScreenshot(shot);
      notify.success("Image imported");
    },
    [setScreenshot],
  );

  const handleStartOver = useCallback(() => {
    useEditorStore.getState().resetEditor();
    setScreenshot(null);
    setView("home");
  }, [setScreenshot, setView]);

  // Paste an image from the clipboard to replace the current shot.
  useEffect(() => {
    async function onPaste(e: ClipboardEvent) {
      if (isTyping(e.target)) return;
      const item = Array.from(e.clipboardData?.items ?? []).find((i) =>
        i.type.startsWith("image/"),
      );
      if (!item) return;
      const blob = item.getAsFile();
      if (!blob) return;
      e.preventDefault();
      try {
        handleImport(await captureResultFromBlob(blob));
      } catch (err) {
        notify.error(err instanceof Error ? err.message : String(err));
      }
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleImport]);

  // Drag-and-drop image files (Tauri intercepts native HTML5 file drops).
  useEffect(() => {
    const unlisten = getCurrentWebview().onDragDropEvent(async (event) => {
      if (event.payload.type !== "drop") return;
      const path = event.payload.paths.find((p) =>
        IMAGE_EXTS.includes(p.split(".").pop()?.toLowerCase() ?? ""),
      );
      if (!path) return;
      try {
        const bytes = await readFile(path);
        const ext = path.split(".").pop()!.toLowerCase();
        const mime = ext === "jpg" || ext === "jpeg" ? "image/jpeg" : `image/${ext}`;
        const blob = new Blob([new Uint8Array(bytes)], { type: mime });
        handleImport(await captureResultFromBlob(blob));
      } catch (err) {
        notify.error(err instanceof Error ? err.message : String(err));
      }
    });
    return () => {
      unlisten.then((fn) => fn());
    };
  }, [handleImport]);

  // Keyboard shortcuts.
  useEffect(() => {
    async function onKeyDown(e: KeyboardEvent) {
      if (isTyping(e.target)) return;
      const editor = useEditorStore.getState();
      const key = e.key.toLowerCase();

      if (e.ctrlKey || e.metaKey) {
        if (key === "z" && !e.shiftKey) {
          e.preventDefault();
          editor.undo();
        } else if ((key === "z" && e.shiftKey) || key === "y") {
          e.preventDefault();
          editor.redo();
        } else if (key === "c") {
          e.preventDefault();
          const frame = frameRef.current;
          if (!frame) return;
          try {
            await api.copyImageClipboard(await frameToBase64(frame));
          } catch (err) {
            notify.error(String(err));
          }
        } else if (key === "s" && !e.shiftKey) {
          e.preventDefault();
          const frame = frameRef.current;
          if (!frame) return;
          try {
            await api.quickSaveImage({
              dataB64: await frameToBase64(frame, {
                format: config.export.defaultFormat,
                jpegQuality: config.export.jpegQuality,
              }),
              folder: config.quickSave.folder || undefined,
              pattern: config.quickSave.pattern,
              format: config.export.defaultFormat,
              jpegQuality: config.export.jpegQuality,
            });
            notify.success("Saved");
          } catch (err) {
            notify.error(String(err));
          }
        } else if (key === "s" && e.shiftKey) {
          e.preventDefault();
          const frame = frameRef.current;
          if (!frame) return;
          try {
            const path = await save({
              defaultPath: `snipshot.${config.export.defaultFormat === "jpeg" ? "jpg" : "png"}`,
              filters: [
                { name: "PNG", extensions: ["png"] },
                { name: "JPEG", extensions: ["jpg", "jpeg"] },
              ],
            });
            if (!path) return;
            const format =
              path.toLowerCase().endsWith(".jpg") ||
              path.toLowerCase().endsWith(".jpeg")
                ? "jpeg"
                : "png";
            await api.saveImage(
              await frameToBase64(frame, {
                format,
                jpegQuality: config.export.jpegQuality,
              }),
              path,
              format,
              config.export.jpegQuality,
            );
            notify.success("Exported");
          } catch (err) {
            notify.error(String(err));
          }
        }
        return;
      }

      if (e.altKey) return;

      if (e.key === "Delete" || e.key === "Backspace") {
        editor.removeSelected();
      } else if (e.key === "Escape") {
        if (previewMode) {
          setPreviewMode(false);
          return;
        }
        editor.setSelectedId(null);
        editor.setActiveTool("select");
      } else if (TOOL_KEYS[key]) {
        editor.setActiveTool(TOOL_KEYS[key]);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [config, previewMode]);

  if (!screenshot) return null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-[var(--color-bg)]">
      <div className="flex min-h-0 flex-1 items-stretch gap-2 p-2 pt-1">
        {!previewMode && <SidePanel onImportImage={handleImport} />}
        <div className="relative min-h-0 min-w-0 flex-1">
          <div
            className={cn(
              "absolute inset-0 overflow-hidden",
              !previewMode && "pb-14 pt-12",
            )}
          >
            <FramePreview screenshot={screenshot} frameRef={frameRef} />
          </div>

          <EditorTopBar
            previewMode={previewMode}
            onPreviewModeChange={setPreviewMode}
            onStartOver={handleStartOver}
          />

          {!previewMode && (
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex justify-center">
              <div className="pointer-events-auto w-full">
                <ExportToolbar frameRef={frameRef} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
