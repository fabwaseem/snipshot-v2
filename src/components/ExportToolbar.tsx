import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Check,
  CircleNotch,
  CopySimple,
  Export,
  Faders,
  FolderOpen,
} from "@phosphor-icons/react";
import { openPath } from "@tauri-apps/plugin-opener";
import { PhIcon } from "@/components/ui/icon";
import { Slider } from "@/components/ui/slider";
import { api } from "@/lib/api";
import { frameToBase64 } from "@/lib/export";
import { notify } from "@/lib/toast";
import { cn, calculateOutputDimensions } from "@/lib/utils";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import type { ExportFormat } from "@/types";

type Scale = 1 | 2 | 3;
type BusyKind = "export" | "copy" | null;

const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: "png", label: "PNG" },
  { id: "jpeg", label: "JPEG" },
  { id: "webp", label: "WebP" },
];

const QUALITIES: { id: Scale; label: string; hint: string }[] = [
  { id: 1, label: "FHD", hint: "1×" },
  { id: 2, label: "4K", hint: "2×" },
  { id: 3, label: "6K", hint: "3×" },
];

interface ExportToolbarProps {
  frameRef: React.RefObject<HTMLDivElement | null>;
}

export function ExportToolbar({ frameRef }: ExportToolbarProps) {
  const screenshot = useAppStore((s) => s.screenshot);
  const config = useAppStore((s) => s.config);
  const updateExport = useAppStore((s) => s.updateExport);
  const padding = useEditorStore((s) => s.padding);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);

  const [scale, setScale] = useState<Scale>(1);
  const [format, setFormat] = useState<ExportFormat>(
    config.export.defaultFormat,
  );
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState<BusyKind>(null);
  const busyLock = useRef(false);
  const barRef = useRef<HTMLDivElement>(null);
  const settingsBtnRef = useRef<HTMLButtonElement>(null);
  const savedTimer = useRef<number | null>(null);

  const dims = screenshot
    ? calculateOutputDimensions(
        screenshot.width,
        screenshot.height,
        padding,
        outputRatio,
        customDimensions,
      )
    : null;

  const outW = dims ? dims.totalWidth * scale : 0;
  const outH = dims ? dims.totalHeight * scale : 0;
  const formatLabel = format === "jpeg" ? "JPEG" : format.toUpperCase();
  const summary = `${scale}× · ${formatLabel}`;
  const exporting = busy === "export";
  const copying = busy === "copy";

  useEffect(() => {
    setFormat(config.export.defaultFormat);
  }, [config.export.defaultFormat]);

  useEffect(() => {
    return () => {
      if (savedTimer.current) window.clearTimeout(savedTimer.current);
    };
  }, []);

  async function run(kind: BusyKind, fn: (frame: HTMLElement) => Promise<void>) {
    const frame = frameRef.current;
    if (!frame || busyLock.current || !kind) return;
    busyLock.current = true;
    setBusy(kind);
    setSaved(false);
    if (savedTimer.current) {
      window.clearTimeout(savedTimer.current);
      savedTimer.current = null;
    }
    try {
      await fn(frame);
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    } finally {
      busyLock.current = false;
      setBusy(null);
    }
  }

  function pickFormat(next: ExportFormat) {
    setFormat(next);
    updateExport({ defaultFormat: next });
  }

  async function exportToFolder(frame: HTMLElement) {
    await api.quickSaveImage({
      dataB64: await frameToBase64(frame, {
        scale,
        format,
        jpegQuality: config.export.jpegQuality,
      }),
      folder: config.quickSave.folder || undefined,
      pattern: config.quickSave.pattern,
      format,
      jpegQuality: config.export.jpegQuality,
    });
    notify.success("Saved");
    setSaved(true);
    savedTimer.current = window.setTimeout(() => setSaved(false), 1500);
  }

  return (
    <div className="flex justify-center px-3 pb-3 pt-1">
      <div
        ref={barRef}
        className="relative flex items-center gap-1.5 panel p-1.5"
      >
        {/* Primary export */}
        <button
          type="button"
          title="Export to save folder (Ctrl+S)"
          disabled={!!busy}
          onClick={() => run("export", exportToFolder)}
          className={cn(
            "group flex min-w-[132px] items-center gap-2.5 rounded-[10px] px-3.5 py-2 text-left transition-all duration-150",
            "bg-[var(--color-accent)] text-[var(--color-accent-ink)]",
            "hover:brightness-110 active:scale-[0.98]",
            "disabled:pointer-events-none disabled:opacity-90",
          )}
        >
          {exporting ? (
            <PhIcon
              icon={CircleNotch}
              active
              size={18}
              className="animate-spin"
            />
          ) : (
            <PhIcon icon={saved ? Check : Export} active size={18} />
          )}
          <span className="flex min-w-0 flex-col leading-none">
            <span className="text-[13px] font-semibold tracking-tight">
              {exporting ? "Saving…" : saved ? "Saved" : "Export"}
            </span>
            <span className="mt-1 text-[10px] font-medium opacity-70">
              {summary}
            </span>
          </span>
        </button>

        {/* Copy */}
        <button
          type="button"
          title="Copy (Ctrl+C)"
          disabled={!!busy}
          onClick={() =>
            run("copy", async (frame) => {
              await api.copyImageClipboard(
                await frameToBase64(frame, { scale, format: "png" }),
              );
              notify.success("Copied");
            })
          }
          className={cn(
            "group flex h-11 w-11 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-fg)]",
            "disabled:pointer-events-none disabled:opacity-60",
          )}
        >
          <PhIcon
            icon={copying ? CircleNotch : CopySimple}
            size={18}
            className={copying ? "animate-spin" : undefined}
            active={copying}
          />
        </button>

        {/* Settings */}
        <button
          ref={settingsBtnRef}
          type="button"
          title="Export settings"
          disabled={!!busy}
          onClick={() => setSettingsOpen((v) => !v)}
          className={cn(
            "group flex h-11 w-11 items-center justify-center rounded-[10px] border transition-colors",
            "disabled:pointer-events-none disabled:opacity-60",
            settingsOpen
              ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
              : "border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-fg)]",
          )}
        >
          <PhIcon icon={Faders} size={18} active={settingsOpen} />
        </button>

        <ExportSettingsPopover
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          anchorRef={barRef}
          format={format}
          onFormat={pickFormat}
          scale={scale}
          onScale={setScale}
          outW={outW}
          outH={outH}
          jpegQuality={config.export.jpegQuality}
          onJpegQuality={(v) => updateExport({ jpegQuality: v })}
          onOpenFolder={async () => {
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

function ExportSettingsPopover({
  open,
  onClose,
  anchorRef,
  format,
  onFormat,
  scale,
  onScale,
  outW,
  outH,
  jpegQuality,
  onJpegQuality,
  onOpenFolder,
}: {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  format: ExportFormat;
  onFormat: (f: ExportFormat) => void;
  scale: Scale;
  onScale: (s: Scale) => void;
  outW: number;
  outH: number;
  jpegQuality: number;
  onJpegQuality: (v: number) => void;
  onOpenFolder: () => void;
}) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const width = 244;

  useEffect(() => {
    if (open) {
      setMounted(true);
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(id);
    }
    setVisible(false);
    if (!mounted) return;
    const t = window.setTimeout(() => setMounted(false), 180);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    function place() {
      const bar = anchorRef.current;
      if (!bar) return;
      const r = bar.getBoundingClientRect();
      let left = r.right - width;
      left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
      const top = r.top - 8; // place above; flip if needed after measure
      setPos({ top, left });
    }
    place();
    // Flip above once we know height
    const id = requestAnimationFrame(() => {
      const menu = menuRef.current;
      const bar = anchorRef.current;
      if (!menu || !bar) return;
      const r = bar.getBoundingClientRect();
      const h = menu.offsetHeight;
      let top = r.top - h - 10;
      if (top < 12) top = r.bottom + 10;
      let left = r.right - width;
      left = Math.max(12, Math.min(left, window.innerWidth - width - 12));
      setPos({ top, left });
    });
    window.addEventListener("resize", place);
    return () => {
      cancelAnimationFrame(id);
      window.removeEventListener("resize", place);
    };
  }, [mounted, anchorRef]);

  useEffect(() => {
    if (!mounted) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mounted, onClose, anchorRef]);

  if (!mounted) return null;

  const showQuality = format === "jpeg" || format === "webp";

  return createPortal(
    <div
      ref={menuRef}
      className="fixed z-[99999] overflow-hidden rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-[0_16px_48px_rgba(0,0,0,0.55)]"
      style={{
        top: pos.top,
        left: pos.left,
        width,
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0)" : "translateY(8px)",
        transition:
          "opacity 180ms cubic-bezier(0.22, 1, 0.36, 1), transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      <div className="flex flex-col gap-3 p-3">
        {/* Format */}
        <div className="space-y-1.5">
          <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
            Export format
          </span>
          <div className="inset grid grid-cols-3 gap-0.5 p-0.5">
            {FORMATS.map((f) => {
              const active = format === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => onFormat(f.id)}
                  className={cn(
                    "relative h-8 rounded-[6px] text-[11px] font-semibold transition-colors",
                    active
                      ? "bg-[var(--color-surface-2)] text-[var(--color-fg)]"
                      : "text-[var(--color-muted)] hover:text-[var(--color-fg)]",
                  )}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Quality / scale */}
        <div className="space-y-1.5">
          <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
            Export quality
          </span>
          <div className="inset grid grid-cols-3 gap-0.5 p-0.5">
            {QUALITIES.map((q) => {
              const active = scale === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  title={`${q.hint} · ${q.label}`}
                  onClick={() => onScale(q.id)}
                  className={cn(
                    "flex h-12 flex-col items-center justify-center gap-0.5 rounded-[6px] transition-colors",
                    active
                      ? "bg-[var(--color-surface-2)] text-[var(--color-fg)]"
                      : "text-[var(--color-muted)] hover:text-[var(--color-fg)]",
                  )}
                >
                  <span className="text-[9px] font-medium tabular-nums opacity-60">
                    {q.hint}
                  </span>
                  <span className="text-[12px] font-semibold tracking-tight">
                    {q.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {showQuality && (
          <Slider
            compact
            label={format === "webp" ? "WebP quality" : "JPEG quality"}
            value={jpegQuality}
            min={50}
            max={100}
            onChange={onJpegQuality}
          />
        )}

        {/* Resolution + folder */}
        <div className="rounded-[8px] border border-[var(--color-border)] px-2.5 py-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-[var(--color-muted)]">
              Output resolution
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--color-fg)]">
              {outW > 0 ? `${outW} × ${outH}` : "—"}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenFolder}
            className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-[10px] font-medium text-[var(--color-muted)] transition-colors hover:bg-white/5 hover:text-[var(--color-fg)]"
          >
            <PhIcon icon={FolderOpen} size={13} />
            Open save folder
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
