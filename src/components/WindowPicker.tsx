import { useEffect, useState } from "react";
import { Browser, ArrowLeft, CircleNotch } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { PhIcon } from "@/components/ui/icon";
import { api } from "@/lib/api";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import type { WindowInfo } from "@/types";
import { cn } from "@/lib/utils";

export function WindowPicker() {
  const setView = useAppStore((s) => s.setView);
  const setScreenshot = useAppStore((s) => s.setScreenshot);
  const adaptToImage = useEditorStore((s) => s.adaptToImage);
  const [windows, setWindows] = useState<WindowInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [capturing, setCapturing] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .listWindows()
      .then((list) => {
        if (cancelled) return;
        setWindows(
          list.filter((w) => !w.isMinimized && w.title && !/snipshot/i.test(w.title)),
        );
      })
      .catch((e) => {
        if (!cancelled) notify.error(String(e));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function capture(id: number) {
    setCapturing(id);
    try {
      await api.hideMain();
      await new Promise((r) => setTimeout(r, 250));
      const shot = await Promise.race([
        api.captureWindow(id),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error("Window capture timed out")), 8000),
        ),
      ]);
      adaptToImage(shot);
      setScreenshot(shot);
      notify.success("Captured", "capture-ready");
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
      setView("windows");
    } finally {
      await api.showMain().catch(() => undefined);
      setCapturing(null);
    }
  }

  return (
    <div className="flex h-full flex-col px-3 pb-3">
      <div className="panel mb-3 flex items-center gap-2.5 p-2">
        <Button
          variant="ghost"
          size="icon-sm"
          icon={ArrowLeft}
          title="Back"
          onClick={() => setView("home")}
        />
        <div className="min-w-0">
          <div className="text-[13px] font-semibold tracking-tight">
            Capture window
          </div>
          <div className="text-[11px] text-[var(--color-muted)]">
            Choose a visible window
          </div>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {loading ? (
          <div className="flex h-36 items-center justify-center gap-2 text-[12px] text-[var(--color-muted)]">
            <PhIcon icon={CircleNotch} size={16} className="animate-spin" active />
            Scanning windows…
          </div>
        ) : windows.length === 0 ? (
          <div className="panel flex h-36 items-center justify-center text-[13px] text-[var(--color-muted)]">
            No capturable windows found
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {windows.map((w) => {
              const busy = capturing === w.id;
              return (
                <button
                  key={w.id}
                  type="button"
                  disabled={capturing !== null}
                  onClick={() => capture(w.id)}
                  className={cn(
                    "group flex items-start gap-3 p-3 text-left transition-all duration-150",
                    "rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)]/95",
                    "shadow-[0_12px_40px_rgba(0,0,0,0.3)] backdrop-blur-md",
                    "hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-2)]/95",
                    "active:scale-[0.99]",
                    "disabled:opacity-50",
                  )}
                >
                  <div
                    className={cn(
                      "mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] border transition-colors",
                      busy
                        ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                        : "border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted)]",
                    )}
                  >
                    {busy ? (
                      <PhIcon
                        icon={CircleNotch}
                        size={18}
                        className="animate-spin"
                        active
                      />
                    ) : (
                      <PhIcon icon={Browser} size={18} />
                    )}
                  </div>
                  <div className="min-w-0 pt-0.5">
                    <div className="truncate text-[13px] font-semibold tracking-tight">
                      {busy ? "Capturing…" : w.title}
                    </div>
                    <div className="mt-1 truncate text-[11px] text-[var(--color-faint)]">
                      {w.appName || "App"} · {w.width}×{w.height}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
