import { useEffect, useState } from "react";
import { AppWindow, ArrowLeft, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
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
      // Minimize instead of hide so we can always restore, and avoid blank-screen traps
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
      notify.success("Window captured");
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
      <div className="flex items-center gap-3 border-b border-[var(--color-border)] px-4 py-3">
        <Button variant="ghost" size="sm" onClick={() => setView("home")}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div>
          <div className="text-sm font-semibold">Capture window</div>
          <div className="text-xs text-[var(--color-muted)]">
            Choose a visible window to screenshot
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-4">
        {loading ? (
          <div className="flex h-40 items-center justify-center text-[var(--color-muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Scanning windows…
          </div>
        ) : windows.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-sm text-[var(--color-muted)]">
            No capturable windows found
          </div>
        ) : (
          <div className="grid gap-2 sm:grid-cols-2">
            {windows.map((w) => (
              <button
                key={w.id}
                type="button"
                disabled={capturing !== null}
                onClick={() => capture(w.id)}
                className="glass flex items-start gap-3 p-3 text-left transition hover:border-[var(--color-border-strong)]"
              >
                <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                  {capturing === w.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <AppWindow className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium">{w.title}</div>
                  <div className="mt-0.5 truncate text-xs text-[var(--color-muted)]">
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
