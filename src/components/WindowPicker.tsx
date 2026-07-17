import { useEffect, useState } from "react";
import { Browser, ArrowLeft, CircleNotch } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { PhIcon } from "@/components/ui/icon";
import { api } from "@/lib/api";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import type { WindowInfo } from "@/types";

export function WindowPicker() {
  const setView = useAppStore((s) => s.setView);
  const setScreenshot = useAppStore((s) => s.setScreenshot);
  const resetEditor = useEditorStore((s) => s.resetEditor);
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
      resetEditor();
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
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-2 border-b border-[var(--color-border)] px-3 py-2">
        <Button
          variant="ghost"
          size="sm"
          icon={ArrowLeft}
          onClick={() => setView("home")}
        >
          Back
        </Button>
        <div>
          <div className="text-[13px] font-semibold">Capture window</div>
          <div className="text-[11px] text-[var(--color-muted)]">
            Choose a visible window
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-3">
        {loading ? (
          <div className="flex h-36 items-center justify-center gap-2 text-[12px] text-[var(--color-muted)]">
            <PhIcon icon={CircleNotch} size={14} className="animate-spin" active />
            Scanning windows…
          </div>
        ) : windows.length === 0 ? (
          <div className="flex h-36 items-center justify-center text-[13px] text-[var(--color-muted)]">
            No capturable windows found
          </div>
        ) : (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {windows.map((w) => (
              <button
                key={w.id}
                type="button"
                disabled={capturing !== null}
                onClick={() => capture(w.id)}
                className="surface flex items-start gap-2.5 p-2.5 text-left transition-colors hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-2)] disabled:opacity-50"
              >
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                  {capturing === w.id ? (
                    <PhIcon icon={CircleNotch} size={14} className="animate-spin" active />
                  ) : (
                    <PhIcon icon={Browser} size={14} />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[12px] font-medium">{w.title}</div>
                  <div className="mt-0.5 truncate text-[10px] text-[var(--color-faint)]">
                    {w.appName || "App"} · {w.width}×{w.height}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
