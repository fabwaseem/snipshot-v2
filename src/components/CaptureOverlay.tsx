import { useEffect, useRef, useState } from "react";
import { CircleNotch, Monitor } from "@phosphor-icons/react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { PhIcon } from "@/components/ui/icon";
import { cn, dataUrlFromCapture } from "@/lib/utils";
import type {
  DisplayCapture,
  OverlayWindowInfo,
  WindowOverlaySession,
} from "@/types";

interface CaptureOverlayProps {
  mode: "region" | "pick" | "window";
  displayIndex: number;
}

function useCancel() {
  const cancelling = useRef(false);
  async function cancel() {
    if (cancelling.current) return;
    cancelling.current = true;
    try {
      await api.cancelOverlay();
    } catch {
      await api.showMain().catch(() => undefined);
    }
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") void cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return cancel;
}

export function CaptureOverlay({ mode, displayIndex }: CaptureOverlayProps) {
  if (mode === "window") {
    return <WindowPickOverlay displayIndex={displayIndex} />;
  }
  return <ScreenshotOverlay mode={mode} displayIndex={displayIndex} />;
}

/**
 * Transparent, live overlay for window picking. The desktop stays visible
 * through the window; only the hovered window gets a highlight. Clicking
 * captures that window's own content (PrintWindow), so overlapping windows
 * are never included.
 */
function WindowPickOverlay({ displayIndex }: { displayIndex: number }) {
  const [session, setSession] = useState<WindowOverlaySession | null>(null);
  const [hoverWin, setHoverWin] = useState<OverlayWindowInfo | null>(null);
  const [busy, setBusy] = useState(false);
  const cancel = useCancel();

  // The OS window is transparent — nothing may paint a background.
  useEffect(() => {
    document.documentElement.classList.add("overlay-transparent");
    return () => document.documentElement.classList.remove("overlay-transparent");
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let i = 0; i < 40; i++) {
        try {
          const s = await api.getWindowOverlaySession(displayIndex);
          if (cancelled) return;
          if (s?.info) {
            setSession(s);
            return;
          }
        } catch {
          /* retry */
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      if (!cancelled) {
        await api.cancelOverlay().catch(() => undefined);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [displayIndex]);

  const info = session?.info;
  const windows = session?.windows ?? [];

  // Physical pixels per CSS pixel of this display's overlay.
  const scaleX = info ? info.width / window.innerWidth : 1;
  const scaleY = info ? info.height / window.innerHeight : 1;

  function windowAtCursor(clientX: number, clientY: number) {
    if (!info) return null;
    const gx = info.x + clientX * scaleX;
    const gy = info.y + clientY * scaleY;
    // Windows are z-ordered topmost-first; the first hit wins.
    return (
      windows.find(
        (w) => gx >= w.x && gy >= w.y && gx < w.x + w.width && gy < w.y + w.height,
      ) ?? null
    );
  }

  const hoverRect =
    hoverWin && info
      ? {
          x: (hoverWin.x - info.x) / scaleX,
          y: (hoverWin.y - info.y) / scaleY,
          w: hoverWin.width / scaleX,
          h: hoverWin.height / scaleY,
        }
      : null;

  async function pickWindow(w: OverlayWindowInfo) {
    if (busy) return;
    setBusy(true);
    try {
      await api.finishWindowCapture(w.id);
    } catch {
      setBusy(false);
      await cancel();
    }
  }

  return (
    <div
      className="relative h-dvh w-dvw cursor-crosshair select-none overflow-hidden bg-transparent"
      onMouseMove={(e) => setHoverWin(windowAtCursor(e.clientX, e.clientY))}
      onMouseLeave={() => setHoverWin(null)}
      onMouseUp={async (e) => {
        if (busy || e.button !== 0) return;
        const w = windowAtCursor(e.clientX, e.clientY);
        if (w) await pickWindow(w);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        void cancel();
      }}
    >
      {hoverRect && hoverWin && (
        <div
          className="pointer-events-none absolute border-2 border-[var(--color-accent)] bg-[rgba(255,138,76,0.14)]"
          style={{
            left: hoverRect.x,
            top: hoverRect.y,
            width: hoverRect.w,
            height: hoverRect.h,
          }}
        >
          <div
            className={cn(
              "absolute left-0 flex max-w-full items-center gap-2",
              hoverRect.y > 40 ? "-top-1 -translate-y-full" : "top-1",
            )}
          >
            <div className="truncate rounded bg-black/80 px-2 py-1 text-xs text-white">
              {busy ? (
                <PhIcon icon={CircleNotch} size={12} className="mr-1 inline animate-spin" active />
              ) : null}
              {hoverWin.title}
              <span className="ml-2 font-mono text-[10px] text-white/60">
                {hoverWin.width}×{hoverWin.height}
              </span>
            </div>
          </div>
        </div>
      )}

      <div
        className="absolute left-1/2 top-5 z-20 flex -translate-x-1/2 items-center gap-3"
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
      >
        <div className="rounded-full bg-black/80 px-4 py-2 text-xs text-white">
          {session
            ? "Click a window to capture it · Esc to cancel"
            : "Loading windows…"}
        </div>
        <Button size="sm" variant="secondary" onClick={() => void cancel()}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/**
 * Fullscreen frozen-screenshot overlay for ONE monitor. One of these windows
 * is opened per display. Pick mode: click anywhere to capture this whole
 * display. Region mode: drag to select an area of this display.
 */
function ScreenshotOverlay({
  mode,
  displayIndex,
}: {
  mode: "region" | "pick";
  displayIndex: number;
}) {
  const [capture, setCapture] = useState<DisplayCapture | null>(null);
  const [hover, setHover] = useState(false);
  const [busy, setBusy] = useState(false);
  const [start, setStart] = useState<{ x: number; y: number } | null>(null);
  const [current, setCurrent] = useState<{ x: number; y: number } | null>(null);
  const dragging = useRef(false);
  const cancel = useCancel();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (let i = 0; i < 40; i++) {
        try {
          const c = await api.getOverlayDisplay(displayIndex);
          if (cancelled) return;
          if (c?.screenshot) {
            setCapture(c);
            return;
          }
        } catch {
          /* retry */
        }
        await new Promise((r) => setTimeout(r, 100));
      }
      if (!cancelled) {
        await api.cancelOverlay().catch(() => undefined);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [displayIndex]);

  const shot = capture?.screenshot;
  const info = capture?.info;

  async function pickDisplay() {
    if (busy) return;
    setBusy(true);
    try {
      await api.confirmDisplayCapture(displayIndex);
    } catch {
      setBusy(false);
      await cancel();
    }
  }

  async function confirmRegion(r: { x: number; y: number; w: number; h: number }) {
    if (!shot || r.w < 4 || r.h < 4) {
      setStart(null);
      setCurrent(null);
      return;
    }
    setBusy(true);
    try {
      const scaleX = shot.width / window.innerWidth;
      const scaleY = shot.height / window.innerHeight;
      await api.finishRegionCapture(
        displayIndex,
        Math.max(0, Math.round(r.x * scaleX)),
        Math.max(0, Math.round(r.y * scaleY)),
        Math.round(r.w * scaleX),
        Math.round(r.h * scaleY),
      );
    } catch {
      setBusy(false);
      await cancel();
    }
  }

  const rect =
    start && current
      ? {
          x: Math.min(start.x, current.x),
          y: Math.min(start.y, current.y),
          w: Math.abs(current.x - start.x),
          h: Math.abs(current.y - start.y),
        }
      : null;

  if (!shot) {
    return (
      <div className="flex h-dvh w-dvw items-center justify-center bg-black/80">
        <PhIcon icon={CircleNotch} size={22} className="animate-spin text-white/70" active />
      </div>
    );
  }

  return (
    <div
      className={cn(
        "relative h-dvh w-dvw select-none overflow-hidden bg-black",
        mode === "region" ? "cursor-crosshair" : "cursor-pointer",
      )}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false);
        dragging.current = false;
        setStart(null);
        setCurrent(null);
      }}
      onMouseDown={(e) => {
        if (mode !== "region" || busy || e.button !== 0) return;
        dragging.current = true;
        setStart({ x: e.clientX, y: e.clientY });
        setCurrent({ x: e.clientX, y: e.clientY });
      }}
      onMouseMove={(e) => {
        if (!dragging.current) return;
        setCurrent({ x: e.clientX, y: e.clientY });
      }}
      onMouseUp={async (e) => {
        if (busy || e.button !== 0) return;
        if (mode === "pick") {
          await pickDisplay();
          return;
        }
        if (!dragging.current) return;
        dragging.current = false;
        if (rect) await confirmRegion(rect);
      }}
    >
      <img
        src={dataUrlFromCapture(shot.data)}
        alt=""
        className="pointer-events-none absolute inset-0 h-full w-full"
        draggable={false}
      />

      {/* Dim layer; region selection punches through it */}
      {(mode === "pick" || !rect) && (
        <div
          className={cn(
            "pointer-events-none absolute inset-0 transition-colors",
            mode === "pick" && hover ? "bg-black/25" : "bg-black/50",
          )}
        />
      )}

      {mode === "pick" && (
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            boxShadow: hover
              ? "inset 0 0 0 4px #ff8a4c"
              : "inset 0 0 0 1px rgba(255,196,150,0.35)",
          }}
        />
      )}

      {mode === "pick" && info && (
        <div className="pointer-events-none absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-2 text-white">
          <div
            className={cn(
              "flex h-16 w-16 items-center justify-center rounded-2xl",
              hover
                ? "bg-[var(--color-accent-soft)] text-[var(--color-accent)]"
                : "bg-black/40",
            )}
          >
            {busy ? (
              <PhIcon icon={CircleNotch} size={26} className="animate-spin" active />
            ) : (
              <PhIcon icon={Monitor} size={26} />
            )}
          </div>
          <div className="rounded-full bg-black/55 px-3 py-1 text-xs">
            {info.index + 1}
            {info.isPrimary ? " · Primary" : ""} · {info.width}×{info.height}
          </div>
        </div>
      )}

      {mode === "region" && rect && (
        <div
          className="pointer-events-none absolute border-2 border-[var(--color-accent)] shadow-[0_0_0_9999px_rgba(0,0,0,0.45)]"
          style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}
        >
          <div className="absolute -top-7 left-0 rounded bg-black/70 px-2 py-0.5 font-mono text-[11px] text-white">
            {Math.round((rect.w * shot.width) / window.innerWidth)}×
            {Math.round((rect.h * shot.height) / window.innerHeight)}
          </div>
        </div>
      )}

      <div
        className="absolute left-1/2 top-5 z-20 flex -translate-x-1/2 items-center gap-3"
        onMouseDown={(e) => e.stopPropagation()}
        onMouseUp={(e) => e.stopPropagation()}
      >
        <div className="rounded-full bg-black/70 px-4 py-2 text-xs text-white">
          {mode === "pick"
            ? "Click to capture this display · Esc to cancel"
            : "Drag to select a region · Esc to cancel"}
        </div>
        <Button size="sm" variant="secondary" onClick={() => void cancel()}>
          Cancel
        </Button>
      </div>
    </div>
  );
}
