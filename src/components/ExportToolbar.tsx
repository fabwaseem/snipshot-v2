import { useRef, useState } from "react";
import type Konva from "konva";
import { Copy, Download, Save, ArrowLeft, FolderOpen, Check } from "lucide-react";
import { save } from "@tauri-apps/plugin-dialog";
import { openPath } from "@tauri-apps/plugin-opener";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { stageToBase64 } from "@/lib/export";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import { calculateOutputDimensions, cn } from "@/lib/utils";

const SCALES = [1, 2, 3] as const;

interface ExportToolbarProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

export function ExportToolbar({ stageRef }: ExportToolbarProps) {
  const screenshot = useAppStore((s) => s.screenshot);
  const setScreenshot = useAppStore((s) => s.setScreenshot);
  const setView = useAppStore((s) => s.setView);
  const config = useAppStore((s) => s.config);
  const padding = useEditorStore((s) => s.padding);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);
  const [scale, setScale] = useState<(typeof SCALES)[number]>(1);
  const [saved, setSaved] = useState(false);
  const busy = useRef(false);

  const dims = screenshot
    ? calculateOutputDimensions(
        screenshot.width,
        screenshot.height,
        padding,
        outputRatio,
        customDimensions,
      )
    : null;

  async function run(fn: (stage: Konva.Stage) => Promise<void>) {
    const stage = stageRef.current;
    if (!stage || busy.current) return;
    busy.current = true;
    try {
      await fn(stage);
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    } finally {
      busy.current = false;
    }
  }

  return (
    <div className="glass flex flex-wrap items-center gap-2 px-3 py-2">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => {
          setScreenshot(null);
          setView("home");
        }}
      >
        <ArrowLeft className="h-4 w-4" />
        New
      </Button>

      <div className="h-6 w-px bg-[var(--color-border)]" />

      {dims && (
        <span className="font-mono text-[11px] tabular-nums text-[var(--color-muted)]">
          {dims.totalWidth * scale} × {dims.totalHeight * scale}px
        </span>
      )}

      <div className="glass-inset ml-1 flex gap-0.5 p-0.5">
        {SCALES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setScale(s)}
            className={cn(
              "rounded-md px-2 py-1 text-[10px] font-semibold transition",
              scale === s
                ? "bg-white/10 text-[var(--color-fg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                : "text-[var(--color-muted)] hover:text-[var(--color-fg)]/80",
            )}
          >
            {s}x
          </button>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          title="Copy to clipboard (Ctrl+C)"
          onClick={() =>
            run(async (stage) => {
              await api.copyImageClipboard(stageToBase64(stage, { scale }));
              notify.success("Copied to clipboard");
            })
          }
        >
          <Copy className="h-3.5 w-3.5" />
          Copy
        </Button>
        <Button
          variant="secondary"
          size="sm"
          title="Quick save (Ctrl+S)"
          onClick={() =>
            run(async (stage) => {
              await api.quickSaveImage({
                dataB64: stageToBase64(stage, {
                  scale,
                  format: config.export.defaultFormat,
                  jpegQuality: config.export.jpegQuality,
                }),
                folder: config.quickSave.folder || undefined,
                pattern: config.quickSave.pattern,
                format: config.export.defaultFormat,
                jpegQuality: config.export.jpegQuality,
              });
              notify.success("Saved");
              setSaved(true);
              setTimeout(() => setSaved(false), 1500);
            })
          }
        >
          {saved ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Save className="h-3.5 w-3.5" />
          )}
          Quick save
        </Button>
        <Button
          size="sm"
          title="Export as… (Ctrl+Shift+S)"
          onClick={() =>
            run(async (stage) => {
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
                stageToBase64(stage, {
                  scale,
                  format,
                  jpegQuality: config.export.jpegQuality,
                }),
                path,
                format,
                config.export.jpegQuality,
              );
              notify.success("Exported");
            })
          }
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </Button>
        <Button
          variant="ghost"
          size="icon"
          title="Open save folder"
          onClick={async () => {
            try {
              const folder =
                config.quickSave.folder || (await api.defaultSaveFolder());
              await openPath(folder);
            } catch (e) {
              notify.error(String(e));
            }
          }}
        >
          <FolderOpen className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
