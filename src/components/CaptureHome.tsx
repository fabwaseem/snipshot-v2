import { useState } from "react";
import {
  Monitor,
  Crop,
  Browser,
  ImageSquare,
  CircleNotch,
  Keyboard,
} from "@phosphor-icons/react";
import { PhIcon, type PhIconComponent } from "@/components/ui/icon";
import { api } from "@/lib/api";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app";
import type { HotkeyConfig } from "@/types";

/** Turn Tauri accelerator strings into compact UI labels. */
function formatHotkey(accel: string): string {
  return accel
    .replace(/CommandOrControl/gi, "Ctrl")
    .replace(/Control/gi, "Ctrl")
    .replace(/Command/gi, "⌘")
    .replace(/Super/gi, "Win")
    .replace(/PrintScreen/gi, "PrtSc")
    .replace(/\+/g, "+");
}

const actions: {
  id: keyof HotkeyConfig;
  title: string;
  desc: string;
  icon: PhIconComponent;
}[] = [
  {
    id: "fullscreen",
    title: "Fullscreen",
    desc: "Click a screen overlay to capture",
    icon: Monitor,
  },
  {
    id: "region",
    title: "Region",
    desc: "Drag a region on any screen",
    icon: Crop,
  },
  {
    id: "window",
    title: "Window",
    desc: "Click any window on screen",
    icon: Browser,
  },
];

interface CaptureHomeProps {
  onFullscreen: () => Promise<void>;
  onRegion: () => Promise<void>;
  onWindow: () => Promise<void>;
  onImport: () => Promise<void>;
}

export function CaptureHome({
  onFullscreen,
  onRegion,
  onWindow,
  onImport,
}: CaptureHomeProps) {
  const hotkeys = useAppStore((s) => s.config.hotkeys);
  const [busy, setBusy] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);

  async function run(id: keyof HotkeyConfig) {
    setBusy(id);
    try {
      if (id === "fullscreen") await onFullscreen();
      else if (id === "region") await onRegion();
      else await onWindow();
    } catch (e) {
      await api.showMain().catch(() => undefined);
      notify.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  async function importImage() {
    if (busy || importing) return;
    setImporting(true);
    try {
      await onImport();
    } finally {
      setImporting(false);
    }
  }

  const locked = !!busy || importing;

  return (
    <div className="flex h-full flex-col items-center justify-center px-6 pb-12">
      <div className="mb-8 max-w-md text-center">
        <img
          src="/logo.svg"
          alt=""
          width={56}
          height={56}
          className="mx-auto mb-4 h-14 w-14 rounded-[14px] shadow-[0_0_0_1px_var(--color-border)]"
          draggable={false}
        />
        <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[var(--color-accent)]">
          Capture
        </p>
        <h1 className="text-[28px] font-semibold tracking-tight text-[var(--color-fg)]">
          Snipshot
        </h1>
        <p className="mt-2 text-[13px] text-[var(--color-muted)]">
          Capture, frame, annotate, export — fast.
        </p>
      </div>

      {/* Mode cards — same frosted chrome as export / top bar */}
      <div className="grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-3">
        {actions.map((a) => {
          const loading = busy === a.id;
          const isHover = hovered === a.id;
          const hint = formatHotkey(hotkeys[a.id]);
          return (
            <button
              key={a.id}
              type="button"
              disabled={locked}
              onClick={() => run(a.id)}
              onMouseEnter={() => setHovered(a.id)}
              onMouseLeave={() => setHovered(null)}
              className={cn(
                "group relative flex flex-col items-start gap-3.5 p-3.5 text-left transition-all duration-150",
                "panel hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-2)]/95",
                "active:scale-[0.985]",
                "disabled:pointer-events-none disabled:opacity-50",
                "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)]",
              )}
            >
              <div className="flex w-full items-center justify-between gap-2">
                <div
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-[10px] border transition-colors",
                    isHover || loading
                      ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                      : "border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted)]",
                  )}
                >
                  {loading ? (
                    <PhIcon
                      icon={CircleNotch}
                      size={18}
                      className="animate-spin"
                      active
                    />
                  ) : (
                    <PhIcon icon={a.icon} active={isHover} size={18} />
                  )}
                </div>
                <span className="rounded-[6px] border border-[var(--color-border)] bg-[var(--color-inset)] px-1.5 py-0.5 font-mono text-[9px] tabular-nums text-[var(--color-faint)]">
                  {hint}
                </span>
              </div>
              <div>
                <div className="text-[13px] font-semibold tracking-tight text-[var(--color-fg)]">
                  {loading ? "Capturing…" : a.title}
                </div>
                <div className="mt-1 text-[11px] leading-snug text-[var(--color-muted)]">
                  {a.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer actions — pill bar language */}
      <div className="mt-6 flex flex-col items-center gap-3">
        <div className="flex items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-surface)]/80 px-3 py-1.5 text-[11px] text-[var(--color-faint)] shadow-[0_8px_24px_rgba(0,0,0,0.25)] backdrop-blur-md">
          <PhIcon icon={Keyboard} size={13} />
          Hotkeys work while Snipshot is in the tray
        </div>

        <button
          type="button"
          disabled={locked}
          title="Open an image (Ctrl+O)"
          onClick={() => void importImage()}
          className={cn(
            "group flex min-w-[148px] items-center justify-center gap-2.5 rounded-[10px] px-4 py-2.5 transition-all duration-150",
            "bg-[var(--color-accent)] text-[var(--color-accent-ink)]",
            "hover:brightness-110 active:scale-[0.98]",
            "disabled:pointer-events-none disabled:opacity-55",
            "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)]",
          )}
        >
          {importing ? (
            <PhIcon
              icon={CircleNotch}
              size={18}
              className="animate-spin"
              active
            />
          ) : (
            <PhIcon icon={ImageSquare} size={18} active />
          )}
          <span className="flex flex-col items-start leading-none">
            <span className="text-[13px] font-semibold tracking-tight">
              {importing ? "Opening…" : "Open image"}
            </span>
            <span className="mt-1 text-[10px] font-medium opacity-70">
              Ctrl+O
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
