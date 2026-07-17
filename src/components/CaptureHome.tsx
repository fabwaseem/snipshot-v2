import { useState } from "react";
import {
  Monitor,
  Crop,
  AppWindow,
  ImagePlus,
  Loader2,
  Keyboard,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { notify } from "@/lib/toast";
import { cn } from "@/lib/utils";

const actions = [
  {
    id: "fullscreen" as const,
    title: "Fullscreen",
    desc: "Click a screen overlay to capture",
    icon: Monitor,
    hint: "PrtSc",
  },
  {
    id: "region" as const,
    title: "Region",
    desc: "Drag a region on any screen",
    icon: Crop,
    hint: "Ctrl+PrtSc",
  },
  {
    id: "window" as const,
    title: "Window",
    desc: "Click any window on screen",
    icon: AppWindow,
    hint: "Ctrl+Shift+PrtSc",
  },
];

interface CaptureHomeProps {
  onFullscreen: () => Promise<void>;
  onRegion: () => Promise<void>;
  onWindow: () => Promise<void>;
  onImport: () => Promise<void>;
}

export function CaptureHome({ onFullscreen, onRegion, onWindow, onImport }: CaptureHomeProps) {
  const [busy, setBusy] = useState<string | null>(null);

  async function run(id: "fullscreen" | "region" | "window") {
    setBusy(id);
    try {
      if (id === "fullscreen") {
        await onFullscreen();
      } else if (id === "region") {
        await onRegion();
      } else {
        await onWindow();
      }
    } catch (e) {
      await api.showMain().catch(() => undefined);
      notify.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex h-full flex-col items-center justify-center px-8 pb-16">
      <div className="mb-10 max-w-lg text-center">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.2em] text-[var(--color-accent)]">
          Capture
        </p>
        <h1 className="text-4xl font-semibold tracking-tight text-[var(--color-fg)]">
          Snipshot
        </h1>
        <p className="mt-3 text-sm text-[var(--color-muted)]">
          Fast screenshots with a polished annotation editor. Capture fullscreen,
          a region, or a window — then frame and export.
        </p>
      </div>

      <div className="grid w-full max-w-3xl grid-cols-1 gap-3 sm:grid-cols-3">
        {actions.map((a) => {
          const Icon = a.icon;
          const loading = busy === a.id;
          return (
            <button
              key={a.id}
              type="button"
              disabled={!!busy}
              onClick={() => run(a.id)}
              className={cn(
                "glass group relative flex flex-col items-start gap-4 p-5 text-left transition",
                "hover:border-[var(--color-border-strong)] hover:bg-[var(--color-bg-elevated)]",
                "disabled:opacity-60",
              )}
            >
              <div className="flex w-full items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Icon className="h-5 w-5" />
                  )}
                </div>
                <span className="font-mono text-[10px] text-[var(--color-muted)]">
                  {a.hint}
                </span>
              </div>
              <div>
                <div className="text-sm font-semibold">{a.title}</div>
                <div className="mt-1 text-xs text-[var(--color-muted)]">{a.desc}</div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex items-center gap-2 text-xs text-[var(--color-muted)]">
        <Keyboard className="h-3.5 w-3.5" />
        Global hotkeys work while Snipshot is in the tray
      </div>

      <div className="mt-6 flex items-center gap-2">
        <Button
          variant="secondary"
          disabled={!!busy}
          onClick={() => run("fullscreen")}
        >
          Quick capture
        </Button>
        <Button
          variant="ghost"
          disabled={!!busy}
          title="Open an image to frame and annotate (Ctrl+O)"
          onClick={() => void onImport()}
        >
          <ImagePlus className="h-4 w-4" />
          Open image
        </Button>
      </div>
    </div>
  );
}
