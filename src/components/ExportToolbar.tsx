import { useRef, useState } from "react";
import {
  Copy,
  DownloadSimple,
  FloppyDisk,
  ArrowLeft,
  FolderOpen,
  Check,
} from "@phosphor-icons/react";
import { save } from "@tauri-apps/plugin-dialog";
import { openPath } from "@tauri-apps/plugin-opener";
import { Button } from "@/components/ui/button";
import { ToggleGroup } from "@/components/ui/segmented";
import { Divider } from "@/components/ui/section";
import { api } from "@/lib/api";
import { frameToBase64 } from "@/lib/export";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import { calculateOutputDimensions } from "@/lib/utils";

const SCALES = ["1", "2", "3"] as const;

interface ExportToolbarProps {
  frameRef: React.RefObject<HTMLDivElement | null>;
}

export function ExportToolbar({ frameRef }: ExportToolbarProps) {
  const screenshot = useAppStore((s) => s.screenshot);
  const setScreenshot = useAppStore((s) => s.setScreenshot);
  const setView = useAppStore((s) => s.setView);
  const config = useAppStore((s) => s.config);
  const padding = useEditorStore((s) => s.padding);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);
  const [scaleKey, setScaleKey] = useState<(typeof SCALES)[number]>("1");
  const [saved, setSaved] = useState(false);
  const busy = useRef(false);
  const scale = Number(scaleKey) as 1 | 2 | 3;

  const dims = screenshot
    ? calculateOutputDimensions(
        screenshot.width,
        screenshot.height,
        padding,
        outputRatio,
        customDimensions,
      )
    : null;

  async function run(fn: (frame: HTMLElement) => Promise<void>) {
    const frame = frameRef.current;
    if (!frame || busy.current) return;
    busy.current = true;
    try {
      await fn(frame);
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    } finally {
      busy.current = false;
    }
  }

  return (
    <div className="surface flex flex-wrap items-center gap-1.5 px-2 py-1">
      <Button
        variant="ghost"
        size="sm"
        icon={ArrowLeft}
        onClick={() => {
          setScreenshot(null);
          setView("home");
        }}
      >
        New
      </Button>

      <Divider className="mx-0.5 h-5 w-px self-center" />

      {dims && (
        <span className="font-mono text-[10px] tabular-nums text-faint">
          {dims.totalWidth * scale} × {dims.totalHeight * scale}
        </span>
      )}

      <ToggleGroup
        value={scaleKey}
        onChange={setScaleKey}
        options={SCALES.map((s) => ({ id: s, label: `${s}×` }))}
      />

      <div className="ml-auto flex items-center gap-1">
        <Button
          variant="secondary"
          size="sm"
          icon={Copy}
          title="Copy (Ctrl+C)"
          onClick={() =>
            run(async (frame) => {
              await api.copyImageClipboard(
                await frameToBase64(frame, { scale }),
              );
            })
          }
        >
          Copy
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={saved ? Check : FloppyDisk}
          iconActive={saved}
          title="Quick save (Ctrl+S)"
          onClick={() =>
            run(async (frame) => {
              await api.quickSaveImage({
                dataB64: await frameToBase64(frame, {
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
          Save
        </Button>
        <Button
          size="sm"
          icon={DownloadSimple}
          title="Export (Ctrl+Shift+S)"
          onClick={() =>
            run(async (frame) => {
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
          Export
        </Button>
        <Button
          variant="ghost"
          size="icon-sm"
          icon={FolderOpen}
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
        />
      </div>
    </div>
  );
}
