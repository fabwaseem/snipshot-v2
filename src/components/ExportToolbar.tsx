import { useRef } from "react";
import type Konva from "konva";
import { Copy, Download, Save, ArrowLeft, FolderOpen } from "lucide-react";
import { save } from "@tauri-apps/plugin-dialog";
import { openPath } from "@tauri-apps/plugin-opener";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import type { OutputRatio } from "@/types";

const RATIOS: OutputRatio[] = ["auto", "1:1", "4:3", "16:9", "9:16", "3:4"];

const BACKGROUNDS = [
  "#12151c",
  "#0a0c10",
  "#ffffff",
  "#1a1020",
  "linear",
];

interface ExportToolbarProps {
  stageRef: React.RefObject<Konva.Stage | null>;
}

async function stageToPngBase64(stage: Konva.Stage): Promise<string> {
  const dataUrl = stage.toDataURL({ pixelRatio: 1, mimeType: "image/png" });
  return dataUrl.replace(/^data:image\/png;base64,/, "");
}

export function ExportToolbar({ stageRef }: ExportToolbarProps) {
  const setScreenshot = useAppStore((s) => s.setScreenshot);
  const setView = useAppStore((s) => s.setView);
  const config = useAppStore((s) => s.config);
  const padding = useEditorStore((s) => s.padding);
  const setPadding = useEditorStore((s) => s.setPadding);
  const cornerRadius = useEditorStore((s) => s.cornerRadius);
  const setCornerRadius = useEditorStore((s) => s.setCornerRadius);
  const shadowSize = useEditorStore((s) => s.shadowSize);
  const setShadowSize = useEditorStore((s) => s.setShadowSize);
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const setBackgroundColor = useEditorStore((s) => s.setBackgroundColor);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const setOutputRatio = useEditorStore((s) => s.setOutputRatio);
  const busy = useRef(false);

  async function withStage(fn: (b64: string) => Promise<void>) {
    const stage = stageRef.current;
    if (!stage || busy.current) return;
    busy.current = true;
    try {
      // Deselect transformer for clean export
      const tr = stage.find("Transformer")[0];
      const nodes = tr && "nodes" in tr ? (tr as Konva.Transformer).nodes() : [];
      if (tr && "nodes" in tr) (tr as Konva.Transformer).nodes([]);
      stage.batchDraw();
      const b64 = await stageToPngBase64(stage);
      if (tr && "nodes" in tr) (tr as Konva.Transformer).nodes(nodes);
      await fn(b64);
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

      <label className="flex items-center gap-2 text-[10px] text-[var(--color-muted)]">
        Pad
        <input
          type="range"
          min={0}
          max={120}
          value={padding}
          onChange={(e) => setPadding(Number(e.target.value))}
          className="w-20 accent-[var(--color-accent)]"
        />
      </label>
      <label className="flex items-center gap-2 text-[10px] text-[var(--color-muted)]">
        Radius
        <input
          type="range"
          min={0}
          max={48}
          value={cornerRadius}
          onChange={(e) => setCornerRadius(Number(e.target.value))}
          className="w-16 accent-[var(--color-accent)]"
        />
      </label>
      <label className="flex items-center gap-2 text-[10px] text-[var(--color-muted)]">
        Shadow
        <input
          type="range"
          min={0}
          max={60}
          value={shadowSize}
          onChange={(e) => setShadowSize(Number(e.target.value))}
          className="w-16 accent-[var(--color-accent)]"
        />
      </label>

      <select
        className="glass-chip h-8 rounded-lg px-2 text-xs"
        value={outputRatio}
        onChange={(e) => setOutputRatio(e.target.value as OutputRatio)}
      >
        {RATIOS.map((r) => (
          <option key={r} value={r}>
            {r}
          </option>
        ))}
      </select>

      <div className="flex items-center gap-1">
        {BACKGROUNDS.map((c) =>
          c === "linear" ? (
            <button
              key={c}
              type="button"
              title="Warm gradient"
              className="h-5 w-5 rounded-full border border-white/20"
              style={{
                background:
                  "linear-gradient(135deg, #ff8a4c, #ff4d6d 55%, #1a1020)",
              }}
              onClick={() => setBackgroundColor("#2a1218")}
            />
          ) : (
            <button
              key={c}
              type="button"
              className="h-5 w-5 rounded-full border border-white/20"
              style={{ background: c }}
              onClick={() => setBackgroundColor(c)}
              title={c}
            />
          ),
        )}
        <input
          type="color"
          value={backgroundColor.startsWith("#") ? backgroundColor : "#12151c"}
          onChange={(e) => setBackgroundColor(e.target.value)}
          className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent"
        />
      </div>

      <div className="ml-auto flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            withStage(async (b64) => {
              await api.copyImageClipboard(b64);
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
          onClick={() =>
            withStage(async (b64) => {
              const path = await api.quickSaveImage({
                dataB64: b64,
                folder: config.quickSave.folder || undefined,
                pattern: config.quickSave.pattern,
                format: config.export.defaultFormat,
                jpegQuality: config.export.jpegQuality,
              });
              notify.success("Saved");
              try {
                await openPath(path);
              } catch {
                /* opener optional */
              }
            })
          }
        >
          <Save className="h-3.5 w-3.5" />
          Quick save
        </Button>
        <Button
          size="sm"
          onClick={() =>
            withStage(async (b64) => {
              const path = await save({
                defaultPath: `snipshot.${config.export.defaultFormat === "jpeg" ? "jpg" : "png"}`,
                filters: [
                  { name: "PNG", extensions: ["png"] },
                  { name: "JPEG", extensions: ["jpg", "jpeg"] },
                ],
              });
              if (!path) return;
              const format = path.toLowerCase().endsWith(".jpg") || path.toLowerCase().endsWith(".jpeg")
                ? "jpeg"
                : "png";
              await api.saveImage(b64, path, format, config.export.jpegQuality);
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
