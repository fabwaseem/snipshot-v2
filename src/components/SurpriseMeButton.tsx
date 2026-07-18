import { useEffect, useRef, useState } from "react";
import { CircleNotch, DiceFive, Sparkle } from "@phosphor-icons/react";
import { PhIcon } from "@/components/ui/icon";
import {
  generateSurpriseLook,
  lookFingerprint,
  useImagePalette,
  type SurpriseLook,
} from "@/lib/magic";
import { cn } from "@/lib/utils";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";

const RECENT_LIMIT = 40;

function applySurpriseLook(look: SurpriseLook) {
  const { styleTuning: currentTuning } = useEditorStore.getState();
  useEditorStore.getState().applyDocument({
    backgroundColor: look.background,
    padding: look.padding,
    cornerRadius: look.cornerRadius,
    frameRoundness: look.frameRoundness,
    shadowSize: look.shadowSize,
    mockupStyle: look.mockupStyle,
    styleTuning: {
      ...currentTuning,
      [look.mockupStyle]: look.styleTuning,
    },
    shadowMode: look.shadowMode,
    shadowOpacity: look.shadowOpacity,
    shadowBlur: look.shadowBlur,
    shadowSpread: look.shadowSpread,
    lightPos: look.lightPos,
    noiseOpacity: look.noiseOpacity,
    bgBlur: look.bgBlur,
    scene: look.scene,
    sceneShadowId: look.sceneShadowId,
    sceneShadowOpacity: look.sceneShadowOpacity,
    shapePack: look.shapePack,
    shapes: look.shapes,
    watermark: look.watermark,
  });
}

/**
 * Accent control matching the Export pill — rolls a look from the shot palette.
 */
export function SurpriseMeButton({ className }: { className?: string }) {
  const screenshot = useAppStore((s) => s.screenshot);
  const palette = useImagePalette(screenshot);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [spin, setSpin] = useState(0);
  const seedRef = useRef(Math.floor(Math.random() * 1e9));
  const recentRef = useRef<string[]>([]);
  const preview = useEditorStore((s) => s.backgroundColor);

  useEffect(() => {
    setReady(palette.length > 0);
  }, [palette]);

  function surprise() {
    if (!palette.length || busy) return;
    setBusy(true);
    setSpin((n) => n + 1);
    seedRef.current = (seedRef.current + 1) >>> 0;
    const seed =
      (seedRef.current * 2654435761 + (Date.now() & 0xffff)) >>> 0;
    const look = generateSurpriseLook(
      palette,
      seed,
      recentRef.current,
      screenshot
        ? { width: screenshot.width, height: screenshot.height }
        : null,
    );
    const fp = lookFingerprint(look);
    recentRef.current = [fp, ...recentRef.current].slice(0, RECENT_LIMIT);
    applySurpriseLook(look);
    requestAnimationFrame(() => setBusy(false));
  }

  return (
    <button
      type="button"
      disabled={!ready || busy}
      onClick={surprise}
      title={
        ready
          ? "Generate a new look from your screenshot colors"
          : "Reading colors…"
      }
      className={cn(
        "group flex min-w-[132px] items-center gap-2.5 rounded-[10px] px-3.5 py-2 text-left transition-all duration-150",
        "bg-[var(--color-accent)] text-[var(--color-accent-ink)]",
        "hover:brightness-110 active:scale-[0.98]",
        "disabled:pointer-events-none disabled:opacity-55",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent-ink)]/40",
        className,
      )}
    >
      <span
        className="relative flex h-[18px] w-[18px] shrink-0 items-center justify-center overflow-hidden rounded-full"
        style={{ background: ready ? preview : "transparent" }}
      >
        {busy ? (
          <PhIcon
            icon={CircleNotch}
            active
            size={16}
            className="animate-spin"
          />
        ) : ready ? (
          <span
            className="inline-flex transition-transform duration-500 ease-out"
            style={{ transform: `rotate(${spin * 90}deg)` }}
          >
            <PhIcon
              icon={DiceFive}
              active
              size={13}
              className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
            />
          </span>
        ) : (
          <PhIcon icon={Sparkle} active size={14} />
        )}
      </span>

      <span className="flex min-w-0 flex-col leading-none">
        <span className="text-[13px] font-semibold tracking-tight">
          {busy ? "Rolling…" : "Surprise"}
        </span>
        <span className="mt-1 text-[10px] font-medium opacity-70">
          {ready ? "New look" : "Reading…"}
        </span>
      </span>
    </button>
  );
}
