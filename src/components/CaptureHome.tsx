import { useState } from "react";
import {
  Monitor,
  Crop,
  Browser,
  ImageSquare,
  CircleNotch,
  Keyboard,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { PhIcon, type PhIconComponent } from "@/components/ui/icon";
import { api } from "@/lib/api";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";

const actions: {
  id: "fullscreen" | "region" | "window";
  title: string;
  desc: string;
  icon: PhIconComponent;
  hint: string;
}[] = [
  {
    id: "fullscreen",
    title: "Fullscreen",
    desc: "Click a screen overlay to capture",
    icon: Monitor,
    hint: "PrtSc",
  },
  {
    id: "region",
    title: "Region",
    desc: "Drag a region on any screen",
    icon: Crop,
    hint: "Ctrl+PrtSc",
  },
  {
    id: "window",
    title: "Window",
    desc: "Click any window on screen",
    icon: Browser,
    hint: "Ctrl+Shift+PrtSc",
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
  const [busy, setBusy] = useState<string | null>(null);
  const [hovered, setHovered] = useState<string | null>(null);

  async function run(id: "fullscreen" | "region" | "window") {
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

  return (
    <div className="flex h-full flex-col items-center justify-center px-6 pb-12">
      <div className="mb-8 max-w-md text-center">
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

      <div className="grid w-full max-w-2xl grid-cols-1 gap-2 sm:grid-cols-3">
        {actions.map((a) => {
          const loading = busy === a.id;
          const isHover = hovered === a.id;
          return (
            <button
              key={a.id}
              type="button"
              disabled={!!busy}
              onClick={() => run(a.id)}
              onMouseEnter={() => setHovered(a.id)}
              onMouseLeave={() => setHovered(null)}
              className={cn(
                "surface group relative flex flex-col items-start gap-3 p-3.5 text-left transition-colors",
                "hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-2)]",
                "disabled:opacity-50",
              )}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-8 w-8 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                  {loading ? (
                    <PhIcon icon={CircleNotch} size={16} className="animate-spin" active />
                  ) : (
                    <PhIcon icon={a.icon} active={isHover} size={16} />
                  )}
                </div>
                <span className="font-mono text-[9px] text-[var(--color-faint)]">
                  {a.hint}
                </span>
              </div>
              <div>
                <div className="text-[13px] font-semibold">{a.title}</div>
                <div className="mt-0.5 text-[11px] text-[var(--color-muted)]">
                  {a.desc}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex items-center gap-1.5 text-[11px] text-[var(--color-faint)]">
        <PhIcon icon={Keyboard} size={13} />
        Hotkeys work while Snipshot is in the tray
      </div>

      <div className="mt-4 flex items-center gap-1.5">
        <Button
          variant="secondary"
          size="lg"
          disabled={!!busy}
          icon={ImageSquare}
          title="Open an image (Ctrl+O)"
          onClick={() => void onImport()}
        >
          Open image
        </Button>
      </div>
    </div>
  );
}
