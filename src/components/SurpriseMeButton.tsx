import { useEffect, useRef, useState } from "react";
import { DiceFive, Sparkle } from "@phosphor-icons/react";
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
    shapeLayout: look.shapeLayout,
    watermark: look.watermark,
  });
}

/**
 * Floating accent control — rolls a fresh mockup look from the shot palette.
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
    const look = generateSurpriseLook(palette, seed, recentRef.current);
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
        "group relative flex h-9 items-center gap-2 overflow-hidden rounded-full pl-1.5 pr-3.5",
        "border border-[var(--color-accent)]/35 bg-[var(--color-surface)]",
        "shadow-[0_8px_28px_-10px_rgba(0,0,0,0.65),0_0_0_1px_oklch(0.72_0.155_72_/_0.12)]",
        "transition-all duration-200",
        "hover:border-[var(--color-accent)]/60 hover:bg-[var(--color-surface-2)]",
        "hover:shadow-[0_10px_32px_-8px_rgba(0,0,0,0.7),0_0_24px_-6px_oklch(0.72_0.155_72_/_0.35)]",
        "active:scale-[0.98]",
        "disabled:pointer-events-none disabled:opacity-45",
        "focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)]",
        className,
      )}
    >
      {/* Soft accent wash */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-80 transition-opacity group-hover:opacity-100"
        style={{
          background: `
            radial-gradient(ellipse 80% 120% at 12% 50%, oklch(0.72 0.155 72 / 0.22), transparent 55%),
            linear-gradient(105deg, oklch(0.72 0.155 72 / 0.08), transparent 55%)
          `,
        }}
      />

      <span
        className="relative flex h-6 w-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/15"
        style={{ background: preview }}
      >
        <span
          className="inline-flex transition-transform duration-500 ease-out"
          style={{ transform: `rotate(${spin * 90}deg)` }}
        >
          <PhIcon
            icon={DiceFive}
            active
            size={13}
            className="text-[var(--color-accent-ink)] drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]"
          />
        </span>
      </span>

      <span className="relative flex flex-col items-start leading-tight">
        <span className="flex items-center gap-1 text-[12px] font-semibold tracking-tight text-[var(--color-fg)]">
          Surprise
          <PhIcon
            icon={Sparkle}
            size={11}
            className="text-[var(--color-accent)] opacity-80"
          />
        </span>
        <span className="text-[9px] font-medium uppercase tracking-[0.12em] text-[var(--color-muted)]">
          {ready ? "New look" : "Reading…"}
        </span>
      </span>
    </button>
  );
}
