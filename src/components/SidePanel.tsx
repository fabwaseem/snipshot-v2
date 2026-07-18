import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  CaretDown,
  DotsThree,
  Eye,
  EyeSlash,
  LockSimple,
  LockSimpleOpen,
  Shuffle,
  Sparkle,
  UploadSimple,
  X,
} from "@phosphor-icons/react";
import { FramePicker } from "@/components/FramePicker";
import { WatermarkButton } from "@/components/WatermarkButton";
import { ShapeLayoutPreview } from "@/components/preview/ShapeSceneLayer";
import { StyleThumb } from "@/components/StyleThumb";
import { ShadowThumb } from "@/components/ShadowThumb";
import { Button } from "@/components/ui/button";
import { PhIcon } from "@/components/ui/icon";
import { ChoiceTile, Section, SwatchGrid } from "@/components/ui/section";
import { ToggleGroup } from "@/components/ui/segmented";
import { SidePopover } from "@/components/ui/side-popover";
import { Slider } from "@/components/ui/slider";
import { useEditorStore } from "@/stores/editor";
import { useAppStore } from "@/stores/app";
import {
  captureResultFromBlob,
  importImageFromDialog,
} from "@/lib/import-image";
import { notify } from "@/lib/toast";
import {
  detectBackgroundType,
  getOriginalImageUrl,
  GRADIENT_CATEGORIES,
  IMAGE_CATEGORIES,
  SOLID_COLORS,
  type BackgroundType,
} from "@/lib/background";
import {
  buildMagicGradientPack,
  hslToRgbCss,
  useImagePalette,
} from "@/lib/magic";
import {
  isStyleTuningDirty,
  STYLE_COLOR_PRESETS,
  STYLE_CONTROL_LABELS,
  STYLE_CONTROLS,
} from "@/lib/mockup-style";
import {
  DEFAULT_SHADOW_SCENE_ID,
  SHADOW_SCENE_COLLAPSED_COUNT,
  SHADOW_SCENE_IDS,
  shadowSceneThumb,
} from "@/lib/shadow-scenes";
import {
  DEFAULT_SHAPE_PACK,
  isShapePack,
  SHAPE_LAYOUT_PREVIEWS,
  SHAPE_LAYOUTS,
  SHAPE_PACKS,
  shapePackThumb,
  shapesFromLayoutPreservingLocked,
  type ShapePackId,
} from "@/lib/shape-scenes";
import { calculateOutputDimensions, cn, dataUrlFromCapture } from "@/lib/utils";
import type {
  CaptureResult,
  MockupStyle,
  SceneType,
  ShadowMode,
} from "@/types";

// ---------- Mockup style grid ----------

const MOCKUP_STYLES: { id: MockupStyle; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "glass", label: "Glass" },
  { id: "inset", label: "Inset" },
  { id: "border", label: "Border" },
  { id: "retro", label: "Retro" },
  { id: "stack", label: "Stack" },
];

function StyleOptions() {
  const mockupStyle = useEditorStore((s) => s.mockupStyle);
  const tuning = useEditorStore((s) => s.styleTuning[s.mockupStyle]);
  const updateStyleTuning = useEditorStore((s) => s.updateStyleTuning);
  const resetStyleTuning = useEditorStore((s) => s.resetStyleTuning);

  const controls = STYLE_CONTROLS[mockupStyle];
  if (!controls.length) return null;

  const labels = STYLE_CONTROL_LABELS[mockupStyle];
  const dirty = isStyleTuningDirty(mockupStyle, tuning);

  return (
    <div className="inset space-y-2 p-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
          Customize
        </span>
        {dirty && (
          <button
            type="button"
            onClick={resetStyleTuning}
            className="text-[10px] text-[var(--color-muted)] transition-colors hover:text-[var(--color-accent)]"
          >
            Reset
          </button>
        )}
      </div>

      {controls.includes("size") && (
        <Slider
          label={labels.size ?? "Size"}
          value={tuning.size}
          min={0}
          max={100}
          unit="%"
          onChange={(size) => updateStyleTuning({ size })}
          compact
        />
      )}

      {controls.includes("gap") && (
        <Slider
          label={labels.gap ?? "Gap"}
          value={tuning.gap}
          min={0}
          max={100}
          unit="%"
          onChange={(gap) => updateStyleTuning({ gap })}
          compact
        />
      )}

      {controls.includes("weight") && (
        <Slider
          label={labels.weight ?? "Weight"}
          value={tuning.weight}
          min={0}
          max={100}
          unit="%"
          onChange={(weight) => updateStyleTuning({ weight })}
          compact
        />
      )}

      {controls.includes("layers") && (
        <Slider
          label={labels.layers ?? "Layers"}
          value={tuning.layers}
          min={1}
          max={6}
          step={1}
          unit=""
          onChange={(layers) => updateStyleTuning({ layers })}
          compact
        />
      )}

      {controls.includes("angle") && (
        <Slider
          label={labels.angle ?? "Direction"}
          value={tuning.angle}
          min={0}
          max={360}
          unit="°"
          onChange={(angle) => updateStyleTuning({ angle })}
          compact
        />
      )}

      {controls.includes("rotation") && (
        <Slider
          label={labels.rotation ?? "Twist"}
          value={tuning.rotation}
          min={-45}
          max={45}
          unit="°"
          onChange={(rotation) => updateStyleTuning({ rotation })}
          compact
        />
      )}

      {controls.includes("opacity") && (
        <Slider
          label={labels.opacity ?? "Opacity"}
          value={tuning.opacity}
          min={0}
          max={100}
          unit="%"
          onChange={(opacity) => updateStyleTuning({ opacity })}
          compact
        />
      )}

      {controls.includes("color") && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-medium uppercase tracking-[0.12em] text-[var(--color-muted)]">
              {labels.color ?? "Color"}
            </span>
            <label className="relative flex h-5 w-5 cursor-pointer overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-border)] shadow-inner">
              <span
                className="absolute inset-0"
                style={{ background: tuning.color }}
              />
              <input
                type="color"
                value={
                  /^#[0-9a-fA-F]{6}$/.test(tuning.color)
                    ? tuning.color
                    : "#ffffff"
                }
                onChange={(e) => updateStyleTuning({ color: e.target.value })}
                className="absolute inset-0 cursor-pointer opacity-0"
                title="Pick color"
              />
            </label>
          </div>
          <div className="grid grid-cols-8 gap-1">
            {STYLE_COLOR_PRESETS.map((c) => {
              const active = tuning.color.toLowerCase() === c.toLowerCase();
              return (
                <button
                  key={c}
                  type="button"
                  title={c}
                  onClick={() => updateStyleTuning({ color: c })}
                  className={cn(
                    "aspect-square rounded-[var(--radius-xs)] border transition-transform hover:scale-105",
                    active
                      ? "border-[var(--color-fg)] ring-1 ring-[var(--color-fg)]"
                      : "border-[var(--color-border)]",
                  )}
                  style={{ background: c }}
                />
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function StyleGrid() {
  const mockupStyle = useEditorStore((s) => s.mockupStyle);
  const setMockupStyle = useEditorStore((s) => s.setMockupStyle);

  return (
    <Section label="Style">
      <div className="grid grid-cols-3 gap-1.5">
        {MOCKUP_STYLES.map((s) => {
          const active = mockupStyle === s.id;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => setMockupStyle(s.id)}
              title={s.label}
              className="group flex flex-col gap-1 text-left"
            >
              <div
                className={cn(
                  "overflow-hidden rounded-[10px] border bg-[var(--color-inset)] transition-colors",
                  active
                    ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                    : "border-[var(--color-border)] group-hover:border-[var(--color-border-strong)]",
                )}
                style={{ aspectRatio: "4 / 3" }}
              >
                <StyleThumb style={s.id} />
              </div>
              <span
                className={cn(
                  "truncate text-center text-[10px] leading-tight",
                  active
                    ? "text-[var(--color-fg)]"
                    : "text-[var(--color-muted)] group-hover:text-[var(--color-fg)]",
                )}
              >
                {s.label}
              </span>
            </button>
          );
        })}
      </div>

      <StyleOptions />
    </Section>
  );
}

// ---------- Border presets ----------

function BorderPresets() {
  const screenshot = useAppStore((s) => s.screenshot);
  const cornerRadius = useEditorStore((s) => s.cornerRadius);
  const setCornerRadius = useEditorStore((s) => s.setCornerRadius);

  const minDim = screenshot
    ? Math.min(screenshot.width, screenshot.height)
    : 800;
  const presets = [
    { label: "Sharp", value: 0, d: "M5 5 L5 19 M5 5 L19 5" },
    {
      label: "Curved",
      value: Math.round(minDim * 0.05),
      d: "M5 19 L5 12 Q5 5 12 5 L19 5",
    },
    {
      label: "Round",
      value: Math.round(minDim * 0.1),
      d: "M5 19 A14 14 0 0 1 19 5",
    },
  ];

  const activePreset = presets.find(
    (p) => Math.abs(cornerRadius - p.value) < 1,
  );

  return (
    <Section label="Border">
      <div className="inset grid grid-cols-3 gap-0.5 p-0.5">
        {presets.map((p) => {
          const active = activePreset?.value === p.value;
          return (
            <button
              key={p.value}
              type="button"
              onClick={() => setCornerRadius(p.value)}
              className={cn(
                "flex min-h-11 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-xs)] transition-colors duration-100",
                active
                  ? "bg-[var(--color-surface-2)] text-[var(--color-fg)]"
                  : "text-[var(--color-muted)] hover:bg-white/4 hover:text-[var(--color-fg)]",
              )}
            >
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <path d={p.d} />
              </svg>
              <span className="text-[9px] font-medium uppercase tracking-[0.1em]">
                {p.label}
              </span>
            </button>
          );
        })}
      </div>
      <Slider
        label="Radius"
        value={cornerRadius}
        min={0}
        max={Math.max(200, Math.round(minDim * 0.12))}
        unit="px"
        onChange={setCornerRadius}
        compact
      />
    </Section>
  );
}

// ---------- Shadow section ----------

const SHADOW_MODES: { id: ShadowMode; label: string }[] = [
  { id: "none", label: "None" },
  { id: "shadow", label: "Shadow" },
];

function LightPad() {
  const lightPos = useEditorStore((s) => s.lightPos);
  const setLightPos = useEditorStore((s) => s.setLightPos);
  const padRef = useRef<HTMLDivElement>(null);
  const [padSize, setPadSize] = useState({ w: 0, h: 0 });
  const HANDLE = 18;

  useEffect(() => {
    const el = padRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setPadSize({ w: el.clientWidth, h: el.clientHeight });
    });
    ro.observe(el);
    setPadSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  function move(clientX: number, clientY: number) {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(
      1,
      Math.max(-1, ((clientX - rect.left) / rect.width) * 2 - 1),
    );
    const y = Math.min(
      1,
      Math.max(-1, ((clientY - rect.top) / rect.height) * 2 - 1),
    );
    setLightPos({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
  }

  const hx = ((lightPos.x + 1) / 2) * Math.max(0, padSize.w - HANDLE);
  const hy = ((lightPos.y + 1) / 2) * Math.max(0, padSize.h - HANDLE);
  const glowX = ((lightPos.x + 1) / 2) * 100;
  const glowY = ((lightPos.y + 1) / 2) * 100;

  return (
    <div
      ref={padRef}
      className="relative w-full cursor-crosshair touch-none overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)]"
      style={{
        aspectRatio: "16 / 10",
        background: `
          radial-gradient(circle at ${glowX}% ${glowY}%, oklch(0.55 0.04 80 / 0.35) 0%, transparent 55%),
          var(--color-inset)
        `,
      }}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (e.buttons & 1) move(e.clientX, e.clientY);
      }}
    >
      {/* Soft grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: `
            linear-gradient(to right, var(--color-border) 1px, transparent 1px),
            linear-gradient(to bottom, var(--color-border) 1px, transparent 1px)
          `,
          backgroundSize: "25% 25%",
          backgroundPosition: "center",
        }}
      />
      {/* Crosshair */}
      <div className="pointer-events-none absolute left-1/2 top-0 h-full w-px -translate-x-1/2 bg-[var(--color-border-strong)]/50" />
      <div className="pointer-events-none absolute left-0 top-1/2 h-px w-full -translate-y-1/2 bg-[var(--color-border-strong)]/50" />
      {/* Corner ticks */}
      {(
        [
          ["left-2 top-2", "border-l border-t"],
          ["right-2 top-2", "border-r border-t"],
          ["left-2 bottom-2", "border-l border-b"],
          ["right-2 bottom-2", "border-r border-b"],
        ] as const
      ).map(([pos, borders]) => (
        <div
          key={pos}
          className={`pointer-events-none absolute h-2.5 w-2.5 border-[var(--color-faint)] ${pos} ${borders}`}
        />
      ))}
      {/* Handle */}
      <div
        className="pointer-events-none absolute z-10 rounded-full"
        style={{
          width: HANDLE,
          height: HANDLE,
          left: hx,
          top: hy,
          background:
            "radial-gradient(circle at 35% 30%, oklch(0.95 0.02 80), oklch(0.72 0.08 72) 55%, oklch(0.45 0.04 72))",
          boxShadow:
            "0 0 0 1px oklch(1 0 0 / 0.2), 0 2px 8px rgba(0,0,0,0.55), 0 0 16px oklch(0.72 0.15 72 / 0.35)",
        }}
      />
    </div>
  );
}

function ShadowSection() {
  const shadowMode = useEditorStore((s) => s.shadowMode);
  const setShadowMode = useEditorStore((s) => s.setShadowMode);
  const shadowOpacity = useEditorStore((s) => s.shadowOpacity);
  const setShadowOpacity = useEditorStore((s) => s.setShadowOpacity);
  const shadowSize = useEditorStore((s) => s.shadowSize);
  const setShadowSize = useEditorStore((s) => s.setShadowSize);
  const shadowBlur = useEditorStore((s) => s.shadowBlur);
  const setShadowBlur = useEditorStore((s) => s.setShadowBlur);
  const shadowSpread = useEditorStore((s) => s.shadowSpread);
  const setShadowSpread = useEditorStore((s) => s.setShadowSpread);

  return (
    <Section label="Shadow">
      <div className="grid grid-cols-2 gap-1.5">
        {SHADOW_MODES.map((m) => {
          const active = shadowMode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setShadowMode(m.id)}
              title={m.label}
              className="group flex flex-col gap-1 text-left"
            >
              <div
                className={cn(
                  "overflow-hidden rounded-[10px] border bg-[var(--color-inset)] transition-colors",
                  active
                    ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                    : "border-[var(--color-border)] group-hover:border-[var(--color-border-strong)]",
                )}
                style={{ aspectRatio: "5 / 3" }}
              >
                <ShadowThumb mode={m.id} />
              </div>
              <span
                className={cn(
                  "truncate text-center text-[10px] leading-tight",
                  active
                    ? "text-[var(--color-fg)]"
                    : "text-[var(--color-muted)] group-hover:text-[var(--color-fg)]",
                )}
              >
                {m.label}
              </span>
            </button>
          );
        })}
      </div>
      {shadowMode === "shadow" && (
        <div className="space-y-2.5">
          <Slider
            label="Opacity"
            value={shadowOpacity}
            min={0}
            max={100}
            unit="%"
            onChange={setShadowOpacity}
            compact
          />
          <Slider
            label="Spread"
            value={shadowSpread}
            min={0}
            max={100}
            onChange={setShadowSpread}
            compact
          />
          <Slider
            label="Blur"
            value={shadowBlur}
            min={0}
            max={100}
            onChange={setShadowBlur}
            compact
          />
          <Slider
            label="Offset"
            value={shadowSize}
            min={0}
            max={100}
            onChange={setShadowSize}
            compact
          />
          <div>
            <div className="mb-1.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
              Direction
            </div>
            <LightPad />
          </div>
        </div>
      )}
    </Section>
  );
}

// ---------- Visibility + Details ----------

function VisibilitySection() {
  const hideMockup = useEditorStore((s) => s.hideMockup);
  const setHideMockup = useEditorStore((s) => s.setHideMockup);
  return (
    <Section label="Visibility">
      <Button
        variant={hideMockup ? "soft" : "secondary"}
        className="w-full"
        icon={hideMockup ? Eye : EyeSlash}
        iconActive={hideMockup}
        onClick={() => setHideMockup(!hideMockup)}
      >
        {hideMockup ? "Show Mockup" : "Hide Mockup"}
      </Button>
    </Section>
  );
}

function DetailsSection() {
  const screenshot = useAppStore((s) => s.screenshot);
  return (
    <Section label="Details">
      <div className="inset space-y-1 p-2.5 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-[var(--color-muted)]">Device</span>
          <span className="text-[var(--color-fg)]">Screenshot</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[var(--color-muted)]">Screen pixels</span>
          <span className="font-mono text-[var(--color-fg)]">
            {screenshot ? `${screenshot.width} × ${screenshot.height}` : "—"}
          </span>
        </div>
      </div>
    </Section>
  );
}

// ---------- Effects & watermark (Frame tab) ----------

function BgEffectsButton() {
  const noiseOpacity = useEditorStore((s) => s.noiseOpacity);
  const setNoiseOpacity = useEditorStore((s) => s.setNoiseOpacity);
  const bgBlur = useEditorStore((s) => s.bgBlur);
  const setBgBlur = useEditorStore((s) => s.setBgBlur);
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const bgType = detectBackgroundType(backgroundColor);

  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const active = noiseOpacity > 0 || bgBlur > 0;
  const previewBlur = Math.max(4, (bgBlur / 100) * 14);
  const previewNoise = Math.max(0.12, noiseOpacity / 100 || 0.18);

  const previewBg =
    bgType === "transparent"
      ? "linear-gradient(135deg, #3a4258, #161a26)"
      : backgroundColor;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={cn(
          "group w-full overflow-hidden rounded-[var(--radius-sm)] border text-left transition-colors",
          active || open
            ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
            : "border-[var(--color-border)] hover:border-[var(--color-border-strong)]",
        )}
      >
        <div
          className="relative overflow-hidden bg-[var(--color-inset)]"
          style={{ aspectRatio: "2.2 / 1" }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: previewBg,
              backgroundSize: "cover",
              backgroundPosition: "center",
              filter: `blur(${previewBlur}px)`,
              transform: "scale(1.2)",
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: "url(/noise.svg)",
              backgroundRepeat: "repeat",
              backgroundSize: "120px 120px",
              opacity: previewNoise,
              mixBlendMode: "overlay",
            }}
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-4">
            <span className="text-[10px] font-semibold text-white/95">
              Noise & Blur
            </span>
          </div>
        </div>
        <div className="truncate px-1 py-0.5 text-center text-[9px] text-[var(--color-muted)] group-hover:text-[var(--color-fg)]">
          Bg effects
        </div>
      </button>

      <SidePopover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={buttonRef}
        width={236}
        maxHeight={320}
      >
        <div className="space-y-3 p-2.5">
          <div className="flex items-center gap-2 border-b border-[var(--color-border)] pb-2">
            <div
              className="relative h-8 w-12 shrink-0 overflow-hidden rounded-[var(--radius-xs)] border border-[var(--color-border)]"
              style={{ background: previewBg, backgroundSize: "cover" }}
            >
              <div
                className="absolute inset-0"
                style={{
                  filter: `blur(${previewBlur * 0.6}px)`,
                  background: previewBg,
                  backgroundSize: "cover",
                  transform: "scale(1.25)",
                }}
              />
              <div
                className="absolute inset-0"
                style={{
                  backgroundImage: "url(/noise.svg)",
                  backgroundSize: "64px 64px",
                  opacity: previewNoise,
                  mixBlendMode: "overlay",
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1 text-[12px] font-semibold text-[var(--color-fg)]">
                <PhIcon
                  icon={Sparkle}
                  size={12}
                  className="text-[var(--color-accent)]"
                />
                Background effects
              </div>
              <div className="text-[10px] text-[var(--color-muted)]">
                Grain and soft focus on the frame
              </div>
            </div>
          </div>

          <Slider
            label="Noise"
            value={noiseOpacity}
            min={0}
            max={100}
            unit="%"
            onChange={setNoiseOpacity}
          />
          <Slider
            label="Blur"
            value={bgBlur}
            min={0}
            max={100}
            onChange={setBgBlur}
          />
        </div>
      </SidePopover>
    </>
  );
}

function EffectsSection() {
  return (
    <Section label="Effects & Watermark">
      <div className="grid grid-cols-2 gap-1">
        <BgEffectsButton />
        <WatermarkButton />
      </div>
    </Section>
  );
}

// ---------- Scene picker (Frame tab) ----------

const SCENES: { id: SceneType; label: string; preview: React.ReactNode }[] = [
  {
    id: "none",
    label: "None",
    preview: (
      <div className="flex h-full w-full items-center justify-center text-[var(--color-muted)]">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M5 5 L19 19" />
        </svg>
      </div>
    ),
  },
  {
    id: "shadow",
    label: "Shadow",
    preview: (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#3a4258] to-[#12151f]">
        <img
          src={shadowSceneThumb(DEFAULT_SHADOW_SCENE_ID)}
          alt=""
          className="h-full w-full object-cover opacity-80"
          draggable={false}
        />
      </div>
    ),
  },
  {
    id: "shapes",
    label: "Shapes",
    preview: (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#2a3144] to-[#12151f]">
        <ShapeLayoutPreview
          pack={DEFAULT_SHAPE_PACK}
          layout={SHAPE_LAYOUT_PREVIEWS[0]!}
        />
      </div>
    ),
  },
];

function ShadowScenePicker() {
  const sceneShadowId = useEditorStore((s) => s.sceneShadowId);
  const setSceneShadowId = useEditorStore((s) => s.setSceneShadowId);
  const sceneShadowOpacity = useEditorStore((s) => s.sceneShadowOpacity);
  const setSceneShadowOpacity = useEditorStore((s) => s.setSceneShadowOpacity);
  const [expanded, setExpanded] = useState(false);

  const visibleIds = useMemo(() => {
    if (expanded) return [...SHADOW_SCENE_IDS];
    const base = [...SHADOW_SCENE_IDS.slice(0, SHADOW_SCENE_COLLAPSED_COUNT)];
    if (base.includes(sceneShadowId as (typeof SHADOW_SCENE_IDS)[number])) {
      return base;
    }
    return [sceneShadowId, ...base.slice(0, SHADOW_SCENE_COLLAPSED_COUNT - 1)];
  }, [expanded, sceneShadowId]);

  return (
    <div className="space-y-2">
      <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
        Shadow scene
      </div>
      <div className="grid grid-cols-3 gap-1">
        {visibleIds.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => setSceneShadowId(id)}
            className={cn(
              "overflow-hidden rounded-[var(--radius-sm)] border transition-colors",
              sceneShadowId === id
                ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                : "border-[var(--color-border)] hover:border-[var(--color-border-strong)]",
            )}
          >
            <div
              className="relative bg-[var(--color-inset)]"
              style={{ aspectRatio: "16 / 9" }}
            >
              <img
                src={shadowSceneThumb(id)}
                alt=""
                className="h-full w-full object-cover"
                loading="lazy"
                draggable={false}
              />
            </div>
          </button>
        ))}

        {!expanded && (
          <button
            type="button"
            title="Show all shadows"
            onClick={() => setExpanded(true)}
            className="overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)] transition-colors hover:border-[var(--color-border-strong)]"
          >
            <div
              className="flex items-center justify-center bg-[var(--color-inset)] text-[var(--color-muted)]"
              style={{ aspectRatio: "16 / 9" }}
            >
              <PhIcon icon={DotsThree} size={20} weight="bold" />
            </div>
          </button>
        )}
      </div>

      {expanded && (
        <button
          type="button"
          className="w-full text-center text-[10px] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
          onClick={() => setExpanded(false)}
        >
          Show less
        </button>
      )}

      <Slider
        label="Opacity"
        value={sceneShadowOpacity}
        min={0}
        max={100}
        unit="%"
        onChange={setSceneShadowOpacity}
        compact
      />
    </div>
  );
}

function ShapeScenePicker() {
  const shapePackRaw = useEditorStore((s) => s.shapePack);
  const setShapePack = useEditorStore((s) => s.setShapePack);
  const setShapes = useEditorStore((s) => s.setShapes);
  const shapes = useEditorStore((s) => s.shapes);
  const selectedShapeId = useEditorStore((s) => s.selectedShapeId);
  const setSelectedShapeId = useEditorStore((s) => s.setSelectedShapeId);
  const updateShape = useEditorStore((s) => s.updateShape);
  const lastLayoutRef = useRef(0);

  const pack: ShapePackId = isShapePack(shapePackRaw)
    ? shapePackRaw
    : DEFAULT_SHAPE_PACK;

  const selected = shapes.find((s) => s.id === selectedShapeId) ?? null;

  const randomizeLayout = () => {
    const layoutCount = SHAPE_LAYOUTS.length;
    if (layoutCount <= 1) return;
    let next = Math.floor(Math.random() * (layoutCount - 1));
    if (next >= lastLayoutRef.current) next += 1;
    lastLayoutRef.current = next;
    setShapes(shapesFromLayoutPreservingLocked(shapes, next, `r${Date.now()}`));
  };

  const locked = !!selected?.locked;

  return (
    <div className="space-y-3">
      <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
        Shapes scene
      </div>

      <div className="grid grid-cols-4 gap-1">
        {SHAPE_PACKS.map((id) => (
          <button
            key={id}
            type="button"
            title={id}
            onClick={() => setShapePack(id)}
            className={cn(
              "overflow-hidden rounded-[var(--radius-sm)] border transition-colors",
              pack === id
                ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                : "border-[var(--color-border)] hover:border-[var(--color-border-strong)]",
            )}
          >
            <div
              className="bg-[var(--color-inset)]"
              style={{ aspectRatio: "1 / 1" }}
            >
              <img
                src={shapePackThumb(id)}
                alt=""
                className="h-full w-full object-contain p-1"
                loading="lazy"
                draggable={false}
              />
            </div>
          </button>
        ))}
      </div>

      <button
        type="button"
        onClick={randomizeLayout}
        className="flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)] px-2 py-1.5 text-[11px] font-medium text-[var(--color-muted)] transition-colors hover:border-[var(--color-border-strong)] hover:text-[var(--color-fg)]"
      >
        <PhIcon icon={Shuffle} size={14} weight="bold" />
        Randomize positions
      </button>

      {selected && (
        <div className="space-y-2 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)] p-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
              Selected shape
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                title={locked ? "Unlock shape" : "Lock shape"}
                onClick={() => updateShape(selected.id, { locked: !locked })}
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-[var(--radius-xs)] transition-colors",
                  locked
                    ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)]"
                    : "text-[var(--color-muted)] hover:bg-white/6 hover:text-[var(--color-fg)]",
                )}
              >
                <PhIcon
                  icon={locked ? LockSimple : LockSimpleOpen}
                  size={13}
                  weight="bold"
                />
              </button>
              <button
                type="button"
                className="text-[10px] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
                onClick={() => setSelectedShapeId(null)}
              >
                Done
              </button>
            </div>
          </div>

          {locked && (
            <p className="text-[10px] leading-snug text-[var(--color-faint)]">
              Locked — style and position are frozen. Unlock to edit.
            </p>
          )}

          <fieldset
            disabled={locked}
            className={cn("space-y-2 border-0 p-0", locked && "opacity-45")}
          >
            <Slider
              label="Opacity"
              value={selected.opacity}
              min={0}
              max={100}
              unit="%"
              onChange={(opacity) =>
                updateShape(
                  selected.id,
                  { opacity },
                  {
                    coalesceKey: `shape-opacity:${selected.id}`,
                  },
                )
              }
              compact
            />
            <Slider
              label="Size"
              value={Math.round(selected.scale * 100)}
              min={20}
              max={220}
              unit="%"
              onChange={(v) =>
                updateShape(
                  selected.id,
                  { scale: v / 100 },
                  {
                    coalesceKey: `shape-scale:${selected.id}`,
                  },
                )
              }
              compact
            />
            <Slider
              label="Blur"
              value={Math.round(selected.blurEm * 100)}
              min={0}
              max={80}
              unit="%"
              onChange={(v) =>
                updateShape(
                  selected.id,
                  { blurEm: v / 100 },
                  {
                    coalesceKey: `shape-blur:${selected.id}`,
                  },
                )
              }
              compact
            />
            <Slider
              label="Rotate"
              value={Math.round(selected.rotate)}
              min={-180}
              max={180}
              unit="°"
              onChange={(rotate) =>
                updateShape(
                  selected.id,
                  { rotate },
                  {
                    coalesceKey: `shape-rotate:${selected.id}`,
                  },
                )
              }
              compact
            />

            <div className="space-y-1">
              <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
                Layer
              </div>
              <ToggleGroup
                value={selected.zIndex < 0 ? "behind" : "front"}
                onChange={(v) =>
                  updateShape(selected.id, {
                    zIndex: v === "behind" ? -1 : 1,
                  })
                }
                grow
                options={[
                  { id: "behind", label: "Behind" },
                  { id: "front", label: "Front" },
                ]}
              />
            </div>
          </fieldset>
        </div>
      )}

      {!selected && (
        <p className="text-[10px] leading-snug text-[var(--color-faint)]">
          Click a shape on the preview to select and drag it.
        </p>
      )}
    </div>
  );
}

function SceneSection() {
  const scene = useEditorStore((s) => s.scene);
  const setScene = useEditorStore((s) => s.setScene);

  return (
    <Section label="Scene">
      <div className="grid grid-cols-3 gap-1">
        {SCENES.map((s) => (
          <ChoiceTile
            key={s.id}
            active={scene === s.id}
            label={s.label}
            aspect="16/9"
            onClick={() => setScene(s.id)}
          >
            {s.preview}
          </ChoiceTile>
        ))}
      </div>
      {scene === "shadow" && <ShadowScenePicker />}
      {scene === "shapes" && <ShapeScenePicker />}
    </Section>
  );
}

// ---------- Magic from-image gradients (under Gradients tab) ----------

const MAGIC_COLLAPSED = 7;

function MagicExpandRow({
  items,
  backgroundColor,
  onSelect,
}: {
  items: string[];
  backgroundColor: string;
  onSelect: (v: string) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  if (!items.length) return null;

  const visible = expanded ? items : items.slice(0, MAGIC_COLLAPSED);
  const hasMore = items.length > MAGIC_COLLAPSED;

  return (
    <div className="grid grid-cols-4 gap-1">
      {visible.map((item) => (
        <button
          key={item.slice(0, 80)}
          type="button"
          onClick={() => onSelect(item)}
          className={cn(
            "aspect-square rounded-[var(--radius-sm)] border transition-transform hover:scale-[1.03]",
            backgroundColor === item
              ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
              : "border-[var(--color-border)]",
          )}
          style={{ background: item }}
        />
      ))}
      {hasMore && (
        <button
          type="button"
          title={expanded ? "Show less" : "Show more"}
          onClick={() => setExpanded((v) => !v)}
          className="flex aspect-square items-center justify-center rounded-[var(--radius-sm)] border border-[var(--color-border)] text-[var(--color-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-fg)]"
        >
          <PhIcon
            icon={CaretDown}
            size={14}
            className={cn("transition-transform", expanded && "rotate-180")}
          />
        </button>
      )}
    </div>
  );
}

function MagicFromImage({ mode }: { mode: "solid" | "gradient" }) {
  const screenshot = useAppStore((s) => s.screenshot);
  const palette = useImagePalette(screenshot);
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const setBackgroundColor = useEditorStore((s) => s.setBackgroundColor);
  const [enabled, setEnabled] = useState<boolean[]>([]);

  useEffect(() => {
    setEnabled(palette.map(() => true));
  }, [screenshot, palette.length]);

  const activeColors = useMemo(() => {
    const on = palette.filter((_, i) => enabled[i] !== false);
    return on.length ? on : palette.slice(0, 1);
  }, [palette, enabled]);

  const pack = useMemo(
    () => buildMagicGradientPack(activeColors),
    [activeColors],
  );

  const toggle = (index: number) => {
    setEnabled((prev) => {
      const next = palette.map((_, i) => prev[i] !== false);
      const activeCount = next.filter(Boolean).length;
      if (next[index] && activeCount <= 1) return prev;
      next[index] = !next[index];
      return next;
    });
  };

  if (!screenshot) {
    return (
      <div className="inset p-2.5 text-center text-[10px] leading-relaxed text-[var(--color-muted)]">
        Capture or import a shot to generate
        <br />
        palette-matched {mode === "solid" ? "colors" : "gradients"}
      </div>
    );
  }

  if (!palette.length) {
    return (
      <div className="inset p-2.5 text-center text-[10px] leading-relaxed text-[var(--color-muted)]">
        Reading colors from your image…
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <div className="flex gap-1">
          {palette.map((c, i) => {
            const on = enabled[i] !== false;
            return (
              <button
                key={`${c.h}-${c.s}-${c.l}-${i}`}
                type="button"
                title={on ? "Exclude from palette" : "Include in palette"}
                onClick={() => toggle(i)}
                className={cn(
                  "relative h-12 flex-1 overflow-hidden rounded-[var(--radius-sm)] border transition-opacity",
                  on
                    ? "border-[var(--color-border-strong)]"
                    : "border-[var(--color-border)] opacity-40",
                )}
                style={{ background: hslToRgbCss(c) }}
              >
                <span
                  className={cn(
                    "absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-sm",
                    !on && "bg-[var(--color-accent)]",
                  )}
                >
                  <PhIcon icon={on ? X : Sparkle} size={9} weight="bold" />
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-center text-[9px] text-[var(--color-faint)]">
          Click colors above to customize palette
        </p>
      </div>

      {mode === "solid" && pack.solids.length > 0 && (
        <MagicExpandRow
          items={pack.solids}
          backgroundColor={backgroundColor}
          onSelect={setBackgroundColor}
        />
      )}

      {mode === "gradient" && pack.gradients.length > 0 && (
        <div className="space-y-1">
          <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
            Gradients
          </div>
          <MagicExpandRow
            items={pack.gradients}
            backgroundColor={backgroundColor}
            onSelect={setBackgroundColor}
          />
        </div>
      )}

      {mode === "gradient" && pack.meshes.length > 0 && (
        <div className="space-y-1">
          <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
            Mesh
          </div>
          <MagicExpandRow
            items={pack.meshes}
            backgroundColor={backgroundColor}
            onSelect={setBackgroundColor}
          />
        </div>
      )}
    </div>
  );
}

// ---------- Background picker ----------

function TransparentBgIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      fill="none"
      viewBox="0 0 24 24"
      aria-hidden
    >
      <rect
        width="24"
        height="24"
        rx="6"
        fill="url(#bg-trans-pat)"
        fillOpacity="0.45"
      />
      <rect
        width="23"
        height="23"
        x="0.5"
        y="0.5"
        rx="5.5"
        stroke="currentColor"
        strokeOpacity="0.2"
      />
      <defs>
        <pattern
          id="bg-trans-pat"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
        >
          <rect width="4" height="4" fill="#c8c8c8" />
          <rect x="4" y="4" width="4" height="4" fill="#c8c8c8" />
          <rect x="4" width="4" height="4" fill="#8e8e8e" />
          <rect y="4" width="4" height="4" fill="#8e8e8e" />
        </pattern>
      </defs>
    </svg>
  );
}

function ColorBgIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="m14.438 10.609-3.542 3.559c-.316.315-.719.425-1.051.073-.34-.377-.269-.724.088-1.088l3.513-3.565-.533-.536-6.364 6.403C4.198 17.823 5.279 17.51 4 19.326l.627.674c1.744-1.281 1.556-.072 3.946-2.466l6.392-6.398zm1.621 1.407.189-.211c.354-.382.378-.827-.01-1.215L16 10.351c1.163-1.051 2.484-1.223 3.283-2.042 1.132-1.147.769-2.759-.031-3.564-.794-.807-2.377-1.152-3.54-.031-.82.797-.984 2.135-2.028 3.306l-.235-.24c-.379-.385-.829-.364-1.209-.01l-.204.19c-.463.43-.367.833.018 1.223l2.79 2.81c.391.393.793.484 1.215.023"
      />
    </svg>
  );
}

function GradientBgIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M15.7 10.845H22V22H2V10.845h6.299v5.576H15.7zM15.7 2H8.299v5.576H15.7z"
      />
    </svg>
  );
}

function ImageBgIcon() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width="22"
      height="22"
      aria-hidden
    >
      <path
        fill="currentColor"
        d="M15.9 3C18.95 3 21 5.14 21 8.325v7.35C21 18.859 18.95 21 15.899 21h-7.8C5.049 21 3 18.859 3 15.675v-7.35C3 5.14 5.049 3 8.099 3zm.992 9.495c-.964-.602-1.709.243-1.91.513-.194.261-.36.549-.536.837-.429.711-.92 1.53-1.771 2.006-1.236.685-2.175.054-2.85-.405a5 5 0 0 0-.745-.44c-.604-.261-1.148.036-1.955 1.062-.424.536-.844 1.067-1.269 1.596-.255.317-.194.806.149 1.017.548.337 1.216.519 1.97.519h7.585c.428 0 .857-.059 1.266-.193a3.33 3.33 0 0 0 2.035-1.9c.322-.765.479-1.694.177-2.467-.1-.256-.25-.495-.461-.705-.553-.549-1.07-1.061-1.685-1.44M8.848 6.6a2.251 2.251 0 0 0 0 4.5c1.24 0 2.25-1.01 2.25-2.25 0-1.241-1.01-2.25-2.25-2.25"
      />
    </svg>
  );
}

const BG_TYPE_OPTIONS: {
  id: BackgroundType;
  label: string;
  icon: ReactNode;
}[] = [
  { id: "transparent", label: "Transparent", icon: <TransparentBgIcon /> },
  { id: "solid", label: "Solids", icon: <ColorBgIcon /> },
  { id: "gradient", label: "Gradient", icon: <GradientBgIcon /> },
  { id: "image", label: "Image", icon: <ImageBgIcon /> },
];

function BackgroundPicker() {
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const setBackgroundColor = useEditorStore((s) => s.setBackgroundColor);
  const bgType = detectBackgroundType(backgroundColor);
  const [customColor, setCustomColor] = useState(
    bgType === "solid" ? backgroundColor : "#12151c",
  );

  function switchType(type: BackgroundType) {
    switch (type) {
      case "transparent":
        setBackgroundColor("transparent");
        break;
      case "solid":
        setBackgroundColor(customColor);
        break;
      case "gradient":
        if (bgType !== "gradient")
          setBackgroundColor(GRADIENT_CATEGORIES.vibrant[0]);
        break;
      case "image":
        if (bgType !== "image")
          setBackgroundColor(
            `url(${getOriginalImageUrl(IMAGE_CATEGORIES.glass[0])})`,
          );
        break;
    }
  }

  async function pickCustomImage() {
    try {
      const shot = await importImageFromDialog();
      if (shot) setBackgroundColor(`url(${dataUrlFromCapture(shot.data)})`);
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <Section label="Background">
      <div className="grid grid-cols-4 gap-1">
        {BG_TYPE_OPTIONS.map((opt) => {
          const active = bgType === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => switchType(opt.id)}
              className="group flex flex-col items-center gap-1"
            >
              <div
                className={cn(
                  "flex aspect-square w-full items-center justify-center rounded-[var(--radius-sm)] border transition-colors",
                  active
                    ? "border-[var(--color-accent)] bg-[var(--color-accent-soft)] text-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                    : "border-[var(--color-border)] bg-[var(--color-inset)] text-[var(--color-muted)] hover:border-[var(--color-border-strong)] hover:text-[var(--color-fg)]",
                )}
              >
                {opt.icon}
              </div>
              <span
                className={cn(
                  "w-full truncate text-center text-[9px] font-medium",
                  active
                    ? "text-[var(--color-fg)]"
                    : "text-[var(--color-faint)]",
                )}
              >
                {opt.label}
              </span>
            </button>
          );
        })}
      </div>

      {bgType === "solid" && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
              From image
            </div>
            <MagicFromImage mode="solid" />
          </div>

          <div className="space-y-2.5 border-t border-[var(--color-border)] pt-3">
            <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
              Catalog
            </div>
            <label className="surface-2 flex h-8 cursor-pointer items-center gap-2 px-2">
              <span
                className="h-4 w-4 rounded-[var(--radius-xs)] border border-[var(--color-border)]"
                style={{ background: customColor }}
              />
              <span className="text-[11px] text-[var(--color-muted)]">
                Custom color
              </span>
              <span className="ml-auto font-mono text-[10px] text-[var(--color-faint)]">
                {customColor}
              </span>
              <input
                type="color"
                className="h-0 w-0 opacity-0"
                value={customColor}
                onChange={(e) => {
                  setCustomColor(e.target.value);
                  setBackgroundColor(e.target.value);
                }}
              />
            </label>
            <SwatchGrid
              items={SOLID_COLORS}
              isSelected={(c) => backgroundColor === c}
              onSelect={(c) => {
                setCustomColor(c);
                setBackgroundColor(c);
              }}
              renderStyle={(c) => ({ background: c })}
            />
          </div>
        </div>
      )}

      {bgType === "gradient" && (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
              From image
            </div>
            <MagicFromImage mode="gradient" />
          </div>

          <div className="space-y-3 border-t border-[var(--color-border)] pt-3">
            <div className="text-[9px] font-semibold uppercase tracking-[0.12em] text-[var(--color-faint)]">
              Catalog
            </div>
            {Object.entries(GRADIENT_CATEGORIES).map(([category, gradients]) => (
              <div key={category}>
                <div className="mb-1 text-[10px] font-medium capitalize text-[var(--color-muted)]">
                  {category}
                </div>
                <SwatchGrid
                  items={gradients}
                  isSelected={(g) => backgroundColor === g}
                  onSelect={setBackgroundColor}
                  renderStyle={(g) => ({ background: g })}
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {bgType === "image" && (
        <div className="space-y-3">
          <Button
            variant="secondary"
            className="w-full"
            icon={UploadSimple}
            onClick={pickCustomImage}
          >
            Use your own image
          </Button>
          {Object.entries(IMAGE_CATEGORIES).map(([category, images]) => (
            <div key={category}>
              <div className="mb-1 text-[10px] font-medium capitalize text-[var(--color-muted)]">
                {category}
              </div>
              <SwatchGrid
                items={images}
                isSelected={(url) =>
                  backgroundColor === `url(${getOriginalImageUrl(url)})` ||
                  backgroundColor === `url(${url})`
                }
                onSelect={(url) =>
                  setBackgroundColor(`url(${getOriginalImageUrl(url)})`)
                }
                renderStyle={(url) => ({ backgroundImage: `url(${url})` })}
              />
            </div>
          ))}
        </div>
      )}
    </Section>
  );
}

function FrameRoundness() {
  const screenshot = useAppStore((s) => s.screenshot);
  const padding = useEditorStore((s) => s.padding);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);
  const frameRoundness = useEditorStore((s) => s.frameRoundness);
  const setFrameRoundness = useEditorStore((s) => s.setFrameRoundness);

  const dims = screenshot
    ? calculateOutputDimensions(
        screenshot.width,
        screenshot.height,
        padding,
        outputRatio,
        customDimensions,
      )
    : { totalWidth: 1920, totalHeight: 1080 };
  const maxRadius = Math.max(
    0,
    Math.floor(Math.min(dims.totalWidth, dims.totalHeight) / 2),
  );

  return (
    <Slider
      label="Roundness"
      value={Math.min(frameRoundness, maxRadius)}
      min={0}
      max={Math.max(maxRadius, 1)}
      unit="px"
      onChange={setFrameRoundness}
      compact
    />
  );
}

// ---------- Panel ----------

/** Circular download-into-tray glyph used by the media drop indicator. */
function MediaDropIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      className={className}
      aria-hidden
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M22.141 7.756q.858 1.99.859 4.25 0 2.248-.859 4.237a11.1 11.1 0 0 1-2.386 3.508 11.4 11.4 0 0 1-3.516 2.384q-1.99.864-4.239.865-2.25 0-4.24-.865a11.4 11.4 0 0 1-3.516-2.378 11 11 0 0 1-2.386-3.5A10.6 10.6 0 0 1 1 12.02a10.6 10.6 0 0 1 .858-4.25 11.2 11.2 0 0 1 2.386-3.515 11.3 11.3 0 0 1 3.516-2.39A10.5 10.5 0 0 1 12 .999q2.249 0 4.239.866a11.4 11.4 0 0 1 3.516 2.383 11.1 11.1 0 0 1 2.386 3.508M12.736 6.68q-.369-.368-.75-.368-.368 0-.736.368l-3.64 3.61q-.245.245-.245.654a.886.886 0 0 0 .913.913.97.97 0 0 0 .668-.273l1.159-1.171 1.049-1.308-.109 2.506v5.163q0 .409.266.674a.91.91 0 0 0 .675.266.91.91 0 0 0 .675-.266.91.91 0 0 0 .265-.674v-5.163l-.095-2.52 1.05 1.322 1.145 1.171a.9.9 0 0 0 .667.273.92.92 0 0 0 .662-.259.88.88 0 0 0 .265-.654.89.89 0 0 0-.259-.654z"
      />
    </svg>
  );
}

function MediaDropZone({
  screenshot,
  onImport,
}: {
  screenshot: CaptureResult | null;
  onImport: (shot: CaptureResult) => void;
}) {
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const dragDepth = useRef(0);

  async function fromFile(file: File) {
    if (!file.type.startsWith("image/")) {
      notify.error("Only image files are supported");
      return;
    }
    setBusy(true);
    try {
      onImport(await captureResultFromBlob(file));
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  async function pickFile() {
    if (busy) return;
    try {
      setBusy(true);
      const shot = await importImageFromDialog();
      if (shot) onImport(shot);
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  function onDragEnter(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current += 1;
    setDragging(true);
  }

  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragging(false);
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
  }

  async function onDrop(e: React.DragEvent) {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = 0;
    setDragging(false);
    const file = Array.from(e.dataTransfer.files).find((f) =>
      f.type.startsWith("image/"),
    );
    if (file) await fromFile(file);
  }

  const previewSrc = screenshot ? dataUrlFromCapture(screenshot.data) : null;

  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        disabled={busy}
        onClick={pickFile}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        className={cn(
          "group relative flex w-full items-center justify-center overflow-hidden rounded-[10px] border border-[var(--color-border)] bg-[var(--color-inset)] transition-colors",
          "min-h-[56px] px-3 py-2",
          dragging &&
            "border-[var(--color-accent)] bg-[var(--color-accent-soft)]",
          busy && "opacity-60",
        )}
      >
        {/* Current media preview */}
        {previewSrc && screenshot && (
          <div className="pointer-events-none relative z-0 flex max-h-[84px] w-full items-center justify-center">
            <div
              className="overflow-hidden rounded-[var(--radius-sm)] shadow-[0_4px_16px_-6px_rgba(0,0,0,0.7)]"
              style={{
                aspectRatio: `${screenshot.width} / ${screenshot.height}`,
                maxWidth: "100%",
                maxHeight: 74,
              }}
            >
              <img
                src={previewSrc}
                alt=""
                draggable={false}
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        )}

        {/* Drop indicator — centered when empty, overlays preview on hover */}
        <div
          className={cn(
            "pointer-events-none absolute inset-0 z-10 flex items-center justify-center transition-opacity",
            previewSrc
              ? "bg-[oklch(0_0_0/0.45)] opacity-0 group-hover:opacity-100"
              : "opacity-100",
            dragging && "opacity-100",
          )}
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-[0_6px_18px_-4px_rgba(0,0,0,0.55)]">
            <MediaDropIcon className="h-5 w-5" />
          </div>
        </div>
      </button>

      <span className="text-center text-[11px] text-[var(--color-muted)]">
        Drop media or click to choose
      </span>
    </div>
  );
}

interface SidePanelProps {
  onImportImage: (shot: CaptureResult) => void;
}

export function SidePanel({ onImportImage }: SidePanelProps) {
  const [tab, setTab] = useState<"mockup" | "frame">("mockup");
  const screenshot = useAppStore((s) => s.screenshot);
  const padding = useEditorStore((s) => s.padding);
  const setPadding = useEditorStore((s) => s.setPadding);

  const maxPadding = screenshot
    ? Math.max(
        80,
        Math.floor(Math.min(screenshot.width, screenshot.height) / 3),
      )
    : 200;

  return (
    <aside className="panel flex h-full w-72 shrink-0 flex-col overflow-hidden">
      <div className="border-b border-[var(--color-border)] p-2.5">
        <ToggleGroup
          grow
          value={tab}
          onChange={setTab}
          options={[
            { id: "mockup", label: "Mockup" },
            { id: "frame", label: "Frame" },
          ]}
        />
      </div>

      <div className="min-h-0 flex-1 space-y-[var(--space-section)] overflow-y-auto p-3">
        {tab === "mockup" && (
          <>
            <Section label="Media">
              <MediaDropZone screenshot={screenshot} onImport={onImportImage} />
            </Section>

            <Slider
              label="Padding"
              value={Math.min(padding, maxPadding)}
              min={0}
              max={maxPadding}
              unit="px"
              onChange={setPadding}
              compact
            />

            <StyleGrid />

            <BorderPresets />

            <ShadowSection />

            <VisibilitySection />

            <DetailsSection />
          </>
        )}

        {tab === "frame" && (
          <>
            <FramePicker />
            <FrameRoundness />
            <EffectsSection />
            <SceneSection />
            <BackgroundPicker />
          </>
        )}
      </div>
    </aside>
  );
}
