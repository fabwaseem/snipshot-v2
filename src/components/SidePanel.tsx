import { useEffect, useMemo, useRef, useState } from "react";
import {
  DiceFive,
  Eye,
  EyeSlash,
  ImageSquare,
  TextT,
  UploadSimple,
  Waves,
} from "@phosphor-icons/react";
import { FramePicker } from "@/components/FramePicker";
import { Button } from "@/components/ui/button";
import { PhIcon } from "@/components/ui/icon";
import {
  ChoiceTile,
  Field,
  Section,
  SwatchGrid,
} from "@/components/ui/section";
import { Segmented, ToggleGroup } from "@/components/ui/segmented";
import { Slider } from "@/components/ui/slider";
import { useEditorStore } from "@/stores/editor";
import { useAppStore } from "@/stores/app";
import { importImageFromDialog } from "@/lib/import-image";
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
  buildMatchedBackgrounds,
  generateSurpriseLook,
  lookFingerprint,
  useImagePalette,
  type SurpriseLook,
} from "@/lib/magic";
import { calculateOutputDimensions, cn, dataUrlFromCapture } from "@/lib/utils";
import type {
  CaptureResult,
  MockupStyle,
  SceneType,
  ShadowMode,
} from "@/types";

const RECENT_LIMIT = 40;

function applySurpriseLook(look: SurpriseLook) {
  const s = useEditorStore.getState();
  s.setBackgroundColor(look.background);
  s.setPadding(look.padding);
  s.setCornerRadius(look.cornerRadius);
  s.setFrameRoundness(look.frameRoundness);
  s.setShadowSize(look.shadowSize);
  s.setMockupStyle(look.mockupStyle);
  s.setShadowMode(look.shadowMode);
  s.setShadowOpacity(look.shadowOpacity);
  s.setLightPos(look.lightPos);
  s.setNoiseOpacity(look.noiseOpacity);
  s.setScene(look.scene);
  s.setWatermarkEnabled(look.watermarkEnabled);
}

function SurpriseMeButton() {
  const screenshot = useAppStore((s) => s.screenshot);
  const palette = useImagePalette(screenshot);
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const seedRef = useRef(Math.floor(Math.random() * 1e9));
  const recentRef = useRef<string[]>([]);
  const preview = useEditorStore((s) => s.backgroundColor);

  // Palette arrives async after capture — unlock once we have colors.
  useEffect(() => {
    setReady(palette.length > 0);
  }, [palette]);

  function surprise() {
    if (!palette.length) return;
    setBusy(true);
    seedRef.current = (seedRef.current + 1) >>> 0;
    // Mix time so rapid clicks never collide even at wraparound.
    const seed =
      (seedRef.current * 2654435761 + (Date.now() & 0xffff)) >>> 0;
    const look = generateSurpriseLook(palette, seed, recentRef.current);
    const fp = lookFingerprint(look);
    recentRef.current = [fp, ...recentRef.current].slice(0, RECENT_LIMIT);
    applySurpriseLook(look);
    requestAnimationFrame(() => setBusy(false));
  }

  return (
    <Button
      variant="secondary"
      className="h-9 w-full justify-start gap-2.5 px-2"
      disabled={!ready || busy}
      onClick={surprise}
      title="Generate a new look from your screenshot colors"
    >
      <span
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[var(--radius-xs)] border border-[var(--color-border)]"
        style={{ background: preview }}
      >
        <PhIcon
          icon={DiceFive}
          active
          size={14}
          className="text-[var(--color-accent-ink)] drop-shadow-[0_0_2px_rgba(0,0,0,0.6)]"
        />
      </span>
      <span className="min-w-0 flex-1 text-left">
        <span className="block text-[12px] font-semibold text-[var(--color-fg)]">
          Surprise me
        </span>
        <span className="block text-[10px] font-normal text-[var(--color-muted)]">
          {ready ? "New look from your colors" : "Reading colors…"}
        </span>
      </span>
    </Button>
  );
}

// ---------- Mockup style grid ----------

const MOCKUP_STYLES: { id: MockupStyle; label: string }[] = [
  { id: "default", label: "Default" },
  { id: "glass-light", label: "Glass Light" },
  { id: "glass-dark", label: "Glass Dark" },
  { id: "liquid-glass", label: "Liquid Glass" },
  { id: "inset-light", label: "Inset Light" },
  { id: "inset-dark", label: "Inset Dark" },
  { id: "outline", label: "Outline" },
  { id: "border", label: "Border" },
  { id: "retro", label: "Retro" },
  { id: "card", label: "Card" },
  { id: "stack", label: "Stack" },
  { id: "stack-2", label: "Stack 2" },
];

function StylePreview({ id }: { id: MockupStyle }) {
  const screen = (
    <div className="h-full w-full rounded-[3px] bg-gradient-to-br from-slate-200 to-slate-400" />
  );
  const box = (wrapClass: string, wrapStyle?: React.CSSProperties, innerStyle?: React.CSSProperties) => (
    <div className={cn("absolute inset-[24%]", wrapClass)} style={wrapStyle}>
      <div className="h-full w-full" style={innerStyle}>
        {screen}
      </div>
    </div>
  );
  switch (id) {
    case "glass-light":
      return box("rounded-[5px] bg-white/35 p-[3px] ring-1 ring-white/50");
    case "glass-dark":
      return box("rounded-[5px] bg-black/45 p-[3px] ring-1 ring-white/20");
    case "liquid-glass":
      return box("rounded-[8px] bg-gradient-to-b from-white/40 to-white/10 p-[4px] ring-1 ring-white/60");
    case "inset-light":
      return box("rounded-[5px] bg-[#f5f5f7] p-[3px]");
    case "inset-dark":
      return box("rounded-[5px] bg-[#191a20] p-[3px] ring-1 ring-white/10");
    case "outline":
      return box("rounded-[5px] p-[3px] ring-1 ring-white/75");
    case "border":
      return box("rounded-[4px] ring-2 ring-white");
    case "retro":
      return box("rounded-[3px] ring-1 ring-black", {
        boxShadow: "3px 3px 0 rgba(0,0,0,0.9)",
      });
    case "card":
      return box("rounded-[6px] bg-white p-[4px]");
    case "stack":
      return box("rounded-[3px]", {
        boxShadow:
          "-4px 4px 0 rgba(255,255,255,0.3), -8px 8px 0 rgba(255,255,255,0.14)",
      });
    case "stack-2":
      return box("rounded-[3px]", {
        boxShadow:
          "0 -5px 0 -2px rgba(255,255,255,0.3), 0 -10px 0 -4px rgba(255,255,255,0.14)",
      });
    default:
      return box("rounded-[3px] shadow-[0_3px_8px_rgba(0,0,0,0.5)]");
  }
}

function StyleGrid() {
  const mockupStyle = useEditorStore((s) => s.mockupStyle);
  const setMockupStyle = useEditorStore((s) => s.setMockupStyle);
  return (
    <Section label="Style">
      <div className="grid grid-cols-3 gap-1">
        {MOCKUP_STYLES.map((s) => (
          <ChoiceTile
            key={s.id}
            active={mockupStyle === s.id}
            label={s.label}
            onClick={() => setMockupStyle(s.id)}
          >
            <StylePreview id={s.id} />
          </ChoiceTile>
        ))}
      </div>
    </Section>
  );
}

// ---------- Border presets ----------

function BorderPresets() {
  const screenshot = useAppStore((s) => s.screenshot);
  const cornerRadius = useEditorStore((s) => s.cornerRadius);
  const setCornerRadius = useEditorStore((s) => s.setCornerRadius);

  const minDim = screenshot ? Math.min(screenshot.width, screenshot.height) : 800;
  const presets = [
    { label: "Sharp", value: 0, d: "M5 5 L5 19 M5 5 L19 5" },
    { label: "Curved", value: Math.round(minDim * 0.05), d: "M5 19 L5 12 Q5 5 12 5 L19 5" },
    { label: "Round", value: Math.round(minDim * 0.1), d: "M5 19 A14 14 0 0 1 19 5" },
  ];

  const activePreset = presets.find((p) => Math.abs(cornerRadius - p.value) < 1);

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

const SHADOW_MODES: { id: ShadowMode; label: string; preview: React.CSSProperties }[] = [
  { id: "none", label: "None", preview: {} },
  {
    id: "spread",
    label: "Spread",
    preview: { boxShadow: "0 6px 14px rgba(0,0,0,0.75)" },
  },
  {
    id: "hug",
    label: "Hug",
    preview: { boxShadow: "0 2px 4px rgba(0,0,0,0.85)" },
  },
  {
    id: "adaptive",
    label: "Adaptive",
    preview: { boxShadow: "-5px 6px 10px rgba(0,0,0,0.75)" },
  },
];

function LightPad() {
  const lightPos = useEditorStore((s) => s.lightPos);
  const setLightPos = useEditorStore((s) => s.setLightPos);
  const padRef = useRef<HTMLDivElement>(null);
  const SIZE = 120;
  const HANDLE = 22;

  function move(clientX: number, clientY: number) {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = Math.min(1, Math.max(-1, ((clientX - rect.left) / rect.width) * 2 - 1));
    const y = Math.min(1, Math.max(-1, ((clientY - rect.top) / rect.height) * 2 - 1));
    setLightPos({ x: Math.round(x * 100) / 100, y: Math.round(y * 100) / 100 });
  }

  return (
    <div className="flex justify-center pt-1">
      <div
        ref={padRef}
        className="inset relative cursor-crosshair touch-none rounded-[var(--radius-sm)]"
        style={{ width: SIZE, height: SIZE }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons & 1) move(e.clientX, e.clientY);
        }}
      >
        <div className="pointer-events-none absolute left-1/2 top-0 h-full w-px bg-[var(--color-border)]" />
        <div className="pointer-events-none absolute left-0 top-1/2 h-px w-full bg-[var(--color-border)]" />
        <div
          className="pointer-events-none absolute rounded-full border border-[var(--color-border-strong)] bg-gradient-to-b from-white/70 to-white/30 shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
          style={{
            width: HANDLE,
            height: HANDLE,
            left: ((lightPos.x + 1) / 2) * (SIZE - HANDLE),
            top: ((lightPos.y + 1) / 2) * (SIZE - HANDLE),
          }}
        />
      </div>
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

  return (
    <Section label="Shadow">
      <div className="grid grid-cols-4 gap-1">
        {SHADOW_MODES.map((m) => (
          <ChoiceTile
            key={m.id}
            active={shadowMode === m.id}
            label={m.label}
            aspect="1/1"
            onClick={() => setShadowMode(m.id)}
          >
            <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#2b3040] to-[#161a26]">
              <div
                className="h-[42%] w-[52%] rounded-[3px] bg-gradient-to-br from-slate-200 to-slate-400"
                style={m.preview}
              />
            </div>
          </ChoiceTile>
        ))}
      </div>
      {shadowMode !== "none" && (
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
            label="Size"
            value={shadowSize}
            min={0}
            max={100}
            onChange={setShadowSize}
            compact
          />
          {shadowMode === "adaptive" && (
            <div>
              <div className="mb-1 text-center text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
                Adjust light
              </div>
              <LightPad />
            </div>
          )}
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

function EffectsSection() {
  const noiseOpacity = useEditorStore((s) => s.noiseOpacity);
  const setNoiseOpacity = useEditorStore((s) => s.setNoiseOpacity);
  const watermarkEnabled = useEditorStore((s) => s.watermarkEnabled);
  const setWatermarkEnabled = useEditorStore((s) => s.setWatermarkEnabled);
  const watermarkText = useEditorStore((s) => s.watermarkText);
  const setWatermarkText = useEditorStore((s) => s.setWatermarkText);

  const noiseOn = noiseOpacity > 0;

  return (
    <Section label="Effects & Watermark">
      <div className="grid grid-cols-2 gap-1">
        <Button
          variant={noiseOn ? "soft" : "secondary"}
          className="h-auto flex-col gap-1 py-2"
          icon={Waves}
          iconActive={noiseOn}
          onClick={() => setNoiseOpacity(noiseOn ? 0 : 25)}
        >
          <span className="text-[10px]">Bg effects</span>
        </Button>
        <Button
          variant={watermarkEnabled ? "soft" : "secondary"}
          className="h-auto flex-col gap-1 py-2"
          icon={TextT}
          iconActive={watermarkEnabled}
          onClick={() => setWatermarkEnabled(!watermarkEnabled)}
        >
          <span className="text-[10px]">Watermark</span>
        </Button>
      </div>
      {noiseOn && (
        <Slider
          label="Noise"
          value={noiseOpacity}
          min={0}
          max={60}
          unit="%"
          onChange={setNoiseOpacity}
          compact
        />
      )}
      {watermarkEnabled && (
        <Field
          value={watermarkText}
          onChange={(e) => setWatermarkText(e.target.value)}
          placeholder="Watermark text"
        />
      )}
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
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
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
        <div className="absolute -left-1 top-0 h-[150%] w-3 rotate-[24deg] bg-black/35" />
        <div className="absolute left-4 top-0 h-[150%] w-2 rotate-[24deg] bg-black/25" />
      </div>
    ),
  },
  {
    id: "shapes",
    label: "Shapes",
    preview: (
      <div className="relative h-full w-full overflow-hidden bg-gradient-to-br from-[#3a4258] to-[#12151f]">
        <div className="absolute -left-2 -top-2 h-7 w-7 rounded-full bg-white/25" />
        <div className="absolute -bottom-3 -right-2 h-8 w-8 rounded-full bg-black/30" />
        <div className="absolute right-3 top-1 h-3.5 w-3.5 rotate-12 rounded-[3px] bg-white/20" />
      </div>
    ),
  },
];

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
            aspect="16/10"
            onClick={() => setScene(s.id)}
          >
            {s.preview}
          </ChoiceTile>
        ))}
      </div>
    </Section>
  );
}

// ---------- Magic backgrounds (Frame tab) ----------

function MatchedBackgrounds() {
  const screenshot = useAppStore((s) => s.screenshot);
  const palette = useImagePalette(screenshot);
  const backgrounds = useMemo(() => buildMatchedBackgrounds(palette), [palette]);
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const setBackgroundColor = useEditorStore((s) => s.setBackgroundColor);

  return (
    <Section label="From image">
      {backgrounds.length ? (
        <SwatchGrid
          items={backgrounds}
          isSelected={(g) => backgroundColor === g}
          onSelect={setBackgroundColor}
          renderStyle={(g) => ({ background: g })}
        />
      ) : (
        <div className="inset p-2.5 text-center text-[10px] leading-relaxed text-[var(--color-muted)]">
          Matched backgrounds appear after
          <br />
          colors are read from your shot
        </div>
      )}
    </Section>
  );
}

// ---------- Background picker ----------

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
        if (bgType !== "gradient") setBackgroundColor(GRADIENT_CATEGORIES.vibrant[0]);
        break;
      case "image":
        if (bgType !== "image")
          setBackgroundColor(`url(${getOriginalImageUrl(IMAGE_CATEGORIES.glass[0])})`);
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
      <Segmented<BackgroundType>
        value={bgType}
        onChange={switchType}
        size="sm"
        options={[
          { id: "transparent", label: "None" },
          { id: "solid", label: "Color" },
          { id: "gradient", label: "Gradient" },
          { id: "image", label: "Image" },
        ]}
      />

      {bgType === "solid" && (
        <div className="space-y-2.5">
          <label className="surface-2 flex h-8 cursor-pointer items-center gap-2 px-2">
            <span
              className="h-4 w-4 rounded-[var(--radius-xs)] border border-[var(--color-border)]"
              style={{ background: customColor }}
            />
            <span className="text-[11px] text-[var(--color-muted)]">Custom color</span>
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
      )}

      {bgType === "gradient" && (
        <div className="space-y-3">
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
                onSelect={(url) => setBackgroundColor(`url(${getOriginalImageUrl(url)})`)}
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

interface SidePanelProps {
  onImportImage: (shot: CaptureResult) => void;
}

export function SidePanel({ onImportImage }: SidePanelProps) {
  const [tab, setTab] = useState<"mockup" | "frame">("mockup");
  const screenshot = useAppStore((s) => s.screenshot);
  const padding = useEditorStore((s) => s.padding);
  const setPadding = useEditorStore((s) => s.setPadding);

  const maxPadding = screenshot
    ? Math.max(80, Math.floor(Math.min(screenshot.width, screenshot.height) / 3))
    : 200;

  async function importImage() {
    try {
      const shot = await importImageFromDialog();
      if (shot) onImportImage(shot);
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <aside className="surface flex w-64 shrink-0 flex-col overflow-hidden">
      <div className="border-b border-[var(--color-border)] p-2">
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

      <div className="min-h-0 flex-1 space-y-[var(--space-section)] overflow-y-auto p-2.5">
        {tab === "mockup" && (
          <>
            <SurpriseMeButton />

            <Section label="Media">
              <button
                type="button"
                onClick={importImage}
                className="surface-2 group flex w-full items-center gap-2.5 p-2 text-left transition-colors hover:border-[var(--color-border-strong)]"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
                  <PhIcon icon={ImageSquare} size={15} />
                </div>
                <div className="min-w-0">
                  <div className="text-[12px] font-medium text-[var(--color-fg)]">
                    Import image
                  </div>
                  <div className="text-[10px] text-[var(--color-muted)]">
                    Browse, drop, or paste (Ctrl+V)
                  </div>
                </div>
              </button>
              {screenshot && (
                <div className="text-right font-mono text-[10px] text-[var(--color-faint)]">
                  {screenshot.width} × {screenshot.height}px
                </div>
              )}
            </Section>

            <StyleGrid />

            <Slider
              label="Padding"
              value={Math.min(padding, maxPadding)}
              min={0}
              max={maxPadding}
              unit="px"
              onChange={setPadding}
              compact
            />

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
            <MatchedBackgrounds />
          </>
        )}
      </div>
    </aside>
  );
}
