import { useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  ImagePlus,
  Sparkles,
  Type as TypeIcon,
  Upload,
  Waves,
} from "lucide-react";
import { LiquidSlider } from "@/components/ui/slider";
import { FramePicker } from "@/components/FramePicker";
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
  buildMagicBackgrounds,
  buildMagicPresets,
  useMagicPalette,
} from "@/lib/magic";
import { calculateOutputDimensions, cn, dataUrlFromCapture } from "@/lib/utils";
import type {
  CaptureResult,
  MockupStyle,
  SceneType,
  ShadowMode,
} from "@/types";

// ---------- Small building blocks ----------

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
      {children}
    </div>
  );
}

function Segmented<T extends string>({
  value,
  options,
  onChange,
  columns,
}: {
  value: T;
  options: { id: T; label: string; icon?: React.ReactNode }[];
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <div
      className="glass-inset grid gap-1 p-1"
      style={{ gridTemplateColumns: `repeat(${columns ?? options.length}, 1fr)` }}
    >
      {options.map((o) => {
        const active = o.id === value;
        return (
          <button
            key={o.id}
            type="button"
            onClick={() => onChange(o.id)}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-1.5 rounded-[8px] px-1 py-2 transition-all duration-150",
              active
                ? "bg-white/10 text-[var(--color-fg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                : "text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-fg)]/80",
            )}
          >
            {o.icon}
            <span className="text-[9px] uppercase tracking-[0.12em]">{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function SwatchGrid({
  items,
  isSelected,
  onSelect,
  renderStyle,
}: {
  items: string[];
  isSelected: (item: string) => boolean;
  onSelect: (item: string) => void;
  renderStyle: (item: string) => React.CSSProperties;
}) {
  const [expanded, setExpanded] = useState(false);
  const visible = expanded ? items : items.slice(0, 7);
  const hasMore = items.length > 7;
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {visible.map((item, i) => (
        <button
          key={i}
          type="button"
          onClick={() => onSelect(item)}
          className={cn(
            "aspect-square rounded-lg border border-white/10 bg-cover bg-center transition-transform duration-150 hover:scale-105",
            isSelected(item) &&
              "ring-2 ring-[var(--color-accent)] ring-offset-1 ring-offset-[#0b0d12]",
          )}
          style={renderStyle(item)}
        />
      ))}
      {hasMore && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="glass-chip flex aspect-square items-center justify-center rounded-lg text-[var(--color-muted)] transition hover:text-[var(--color-fg)]"
          title={expanded ? "Show less" : `+${items.length - 7} more`}
        >
          <ChevronDown
            className={cn("h-4 w-4 transition-transform", expanded && "rotate-180")}
          />
        </button>
      )}
    </div>
  );
}

// ---------- Magic preset panel ----------

function MagicPresetPanel() {
  const screenshot = useAppStore((s) => s.screenshot);
  const palette = useMagicPalette(screenshot);
  const presets = useMemo(() => buildMagicPresets(palette), [palette]);
  const [idx, setIdx] = useState(-1);

  const setBackgroundColor = useEditorStore((s) => s.setBackgroundColor);
  const setPadding = useEditorStore((s) => s.setPadding);
  const setCornerRadius = useEditorStore((s) => s.setCornerRadius);
  const setMockupStyle = useEditorStore((s) => s.setMockupStyle);
  const setShadowMode = useEditorStore((s) => s.setShadowMode);
  const setShadowOpacity = useEditorStore((s) => s.setShadowOpacity);

  function apply(i: number) {
    const p = presets[i];
    if (!p) return;
    setIdx(i);
    setBackgroundColor(p.background);
    setPadding(p.padding);
    setCornerRadius(p.cornerRadius);
    setMockupStyle(p.mockupStyle);
    setShadowMode(p.shadowMode);
    setShadowOpacity(p.shadowOpacity);
  }

  const current = idx >= 0 ? presets[idx] : null;
  const disabled = presets.length === 0;

  return (
    <div className="glass-inset p-3">
      <div className="flex items-center gap-2.5">
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10"
          style={current ? { background: current.background } : undefined}
        >
          {!current && <Sparkles className="h-4 w-4 text-[#f94a73]" />}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-xs font-semibold text-[var(--color-fg)]">
            {current ? current.name : "Magic Preset"}
          </div>
          <div className="text-[10px] text-[var(--color-muted)]">
            {disabled ? "Analyzing colors…" : "Styles from your screenshot"}
          </div>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            disabled={disabled}
            onClick={() => apply(idx <= 0 ? presets.length - 1 : idx - 1)}
            className="glass-chip flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-muted)] transition hover:text-[var(--color-fg)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => apply((idx + 1) % presets.length)}
            className="glass-chip flex h-7 w-7 items-center justify-center rounded-lg text-[var(--color-muted)] transition hover:text-[var(--color-fg)] disabled:opacity-40"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
      <div className="mt-2.5 h-1 overflow-hidden rounded-full bg-white/8">
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#f94a73] via-[#fb7a53] to-[#c893e1] transition-all duration-300"
          style={{
            width: presets.length ? `${((idx + 1) / presets.length) * 100}%` : 0,
          }}
        />
      </div>
    </div>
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
    <div>
      <SectionLabel>Style</SectionLabel>
      <div className="grid grid-cols-3 gap-1.5">
        {MOCKUP_STYLES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setMockupStyle(s.id)}
            className={cn(
              "group overflow-hidden rounded-lg border border-white/10 text-left transition",
              mockupStyle === s.id
                ? "ring-2 ring-[var(--color-accent)] ring-offset-1 ring-offset-[#0b0d12]"
                : "hover:border-white/25",
            )}
          >
            <div className="relative aspect-[4/3] bg-gradient-to-br from-[#232838] to-[#12151f]">
              <StylePreview id={s.id} />
            </div>
            <div className="truncate px-1.5 py-1 text-center text-[9px] text-[var(--color-muted)] group-hover:text-[var(--color-fg)]/80">
              {s.label}
            </div>
          </button>
        ))}
      </div>
    </div>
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

  return (
    <div>
      <SectionLabel>Border</SectionLabel>
      <Segmented
        value={String(presets.find((p) => Math.abs(cornerRadius - p.value) < 1)?.value ?? "custom")}
        options={presets.map((p) => ({
          id: String(p.value),
          label: p.label,
          icon: (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d={p.d} />
            </svg>
          ),
        }))}
        onChange={(v) => setCornerRadius(Number(v))}
      />
      <div className="mt-3">
        <LiquidSlider
          label="Radius"
          value={cornerRadius}
          min={0}
          max={Math.max(200, Math.round(minDim * 0.12))}
          unit="px"
          onChange={setCornerRadius}
        />
      </div>
    </div>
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
        className="glass-inset relative cursor-crosshair touch-none rounded-xl"
        style={{ width: SIZE, height: SIZE }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons & 1) move(e.clientX, e.clientY);
        }}
      >
        {/* Crosshair guides */}
        <div className="pointer-events-none absolute left-1/2 top-0 h-full w-px bg-white/8" />
        <div className="pointer-events-none absolute left-0 top-1/2 h-px w-full bg-white/8" />
        <div
          className="pointer-events-none absolute rounded-full border border-white/40 bg-gradient-to-b from-white/70 to-white/30 shadow-[0_2px_6px_rgba(0,0,0,0.5)]"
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
    <div>
      <SectionLabel>Shadow</SectionLabel>
      <div className="grid grid-cols-4 gap-1.5">
        {SHADOW_MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setShadowMode(m.id)}
            className={cn(
              "group overflow-hidden rounded-lg border border-white/10 transition",
              shadowMode === m.id
                ? "ring-2 ring-[var(--color-accent)] ring-offset-1 ring-offset-[#0b0d12]"
                : "hover:border-white/25",
            )}
          >
            <div className="relative flex aspect-square items-center justify-center bg-gradient-to-br from-[#2b3040] to-[#161a26]">
              <div
                className="h-[42%] w-[52%] rounded-[3px] bg-gradient-to-br from-slate-200 to-slate-400"
                style={m.preview}
              />
            </div>
            <div className="truncate px-1 py-1 text-center text-[9px] text-[var(--color-muted)] group-hover:text-[var(--color-fg)]/80">
              {m.label}
            </div>
          </button>
        ))}
      </div>
      {shadowMode !== "none" && (
        <div className="mt-3 space-y-3">
          <LiquidSlider
            label="Opacity"
            value={shadowOpacity}
            min={0}
            max={100}
            unit="%"
            onChange={setShadowOpacity}
          />
          <LiquidSlider
            label="Size"
            value={shadowSize}
            min={0}
            max={100}
            onChange={setShadowSize}
          />
          {shadowMode === "adaptive" && (
            <div>
              <div className="mb-1 text-center text-[10px] uppercase tracking-[0.14em] text-[var(--color-muted)]">
                Adjust light
              </div>
              <LightPad />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---------- Visibility + Details ----------

function VisibilitySection() {
  const hideMockup = useEditorStore((s) => s.hideMockup);
  const setHideMockup = useEditorStore((s) => s.setHideMockup);
  return (
    <div>
      <SectionLabel>Visibility</SectionLabel>
      <button
        type="button"
        onClick={() => setHideMockup(!hideMockup)}
        className={cn(
          "glass-chip flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-medium transition",
          hideMockup
            ? "text-[var(--color-accent)]"
            : "text-[var(--color-muted)] hover:text-[var(--color-fg)]",
        )}
      >
        {hideMockup ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        {hideMockup ? "Show Mockup" : "Hide Mockup"}
      </button>
    </div>
  );
}

function DetailsSection() {
  const screenshot = useAppStore((s) => s.screenshot);
  return (
    <div>
      <SectionLabel>Details</SectionLabel>
      <div className="glass-inset space-y-1.5 p-3 text-[11px]">
        <div className="flex items-center justify-between">
          <span className="text-[var(--color-muted)]">Device</span>
          <span className="text-[var(--color-fg)]/85">Screenshot</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-[var(--color-muted)]">Screen pixels</span>
          <span className="font-mono text-[var(--color-fg)]/85">
            {screenshot ? `${screenshot.width} × ${screenshot.height}` : "—"}
          </span>
        </div>
      </div>
    </div>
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
    <div>
      <SectionLabel>Effects &amp; Watermark</SectionLabel>
      <div className="grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => setNoiseOpacity(noiseOn ? 0 : 25)}
          className={cn(
            "glass-chip flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 transition",
            noiseOn
              ? "text-[var(--color-accent)] ring-1 ring-[var(--color-accent)]/50"
              : "text-[var(--color-muted)] hover:text-[var(--color-fg)]",
          )}
        >
          <Waves className="h-4 w-4" />
          <span className="text-[10px] font-medium">Bg effects</span>
        </button>
        <button
          type="button"
          onClick={() => setWatermarkEnabled(!watermarkEnabled)}
          className={cn(
            "glass-chip flex flex-col items-center gap-1.5 rounded-xl px-2 py-3 transition",
            watermarkEnabled
              ? "text-[var(--color-accent)] ring-1 ring-[var(--color-accent)]/50"
              : "text-[var(--color-muted)] hover:text-[var(--color-fg)]",
          )}
        >
          <TypeIcon className="h-4 w-4" />
          <span className="text-[10px] font-medium">Watermark</span>
        </button>
      </div>
      {noiseOn && (
        <div className="mt-3">
          <LiquidSlider
            label="Noise"
            value={noiseOpacity}
            min={0}
            max={60}
            unit="%"
            onChange={setNoiseOpacity}
          />
        </div>
      )}
      {watermarkEnabled && (
        <input
          type="text"
          value={watermarkText}
          onChange={(e) => setWatermarkText(e.target.value)}
          placeholder="Watermark text"
          className="glass-inset mt-3 w-full rounded-lg px-3 py-2 text-xs text-[var(--color-fg)] outline-none placeholder:text-[var(--color-muted)] focus:ring-1 focus:ring-[var(--color-accent)]/60"
        />
      )}
    </div>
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
    <div>
      <SectionLabel>Scene</SectionLabel>
      <div className="grid grid-cols-3 gap-1.5">
        {SCENES.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setScene(s.id)}
            className={cn(
              "group overflow-hidden rounded-lg border border-white/10 transition",
              scene === s.id
                ? "ring-2 ring-[var(--color-accent)] ring-offset-1 ring-offset-[#0b0d12]"
                : "hover:border-white/25",
            )}
          >
            <div className="aspect-video">{s.preview}</div>
            <div className="truncate px-1 py-1 text-center text-[9px] text-[var(--color-muted)] group-hover:text-[var(--color-fg)]/80">
              {s.label}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

// ---------- Magic backgrounds (Frame tab) ----------

function MagicBackgrounds() {
  const screenshot = useAppStore((s) => s.screenshot);
  const palette = useMagicPalette(screenshot);
  const backgrounds = useMemo(() => buildMagicBackgrounds(palette), [palette]);
  const backgroundColor = useEditorStore((s) => s.backgroundColor);
  const setBackgroundColor = useEditorStore((s) => s.setBackgroundColor);

  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
        Magic
        <Sparkles className="h-3 w-3 text-[#f94a73]" />
      </div>
      {backgrounds.length ? (
        <SwatchGrid
          items={backgrounds}
          isSelected={(g) => backgroundColor === g}
          onSelect={setBackgroundColor}
          renderStyle={(g) => ({ background: g })}
        />
      ) : (
        <div className="glass-inset p-3 text-center text-[10px] leading-relaxed text-[var(--color-muted)]">
          Uses your screenshot's colors to
          <br />
          generate matching backgrounds
        </div>
      )}
    </div>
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
    <div>
      <SectionLabel>Background</SectionLabel>
      <Segmented<BackgroundType>
        value={bgType}
        onChange={switchType}
        options={[
          {
            id: "transparent",
            label: "None",
            icon: <div className="checkerboard h-5 w-5 rounded-md border border-white/15" />,
          },
          {
            id: "solid",
            label: "Color",
            icon: (
              <div
                className="h-5 w-5 rounded-md border border-white/15"
                style={{ background: "linear-gradient(135deg, #ff8a4c, #ff5962)" }}
              />
            ),
          },
          {
            id: "gradient",
            label: "Gradient",
            icon: (
              <div
                className="h-5 w-5 rounded-md border border-white/15"
                style={{ background: "linear-gradient(135deg, #4facfe, #b721ff)" }}
              />
            ),
          },
          {
            id: "image",
            label: "Image",
            icon: (
              <div
                className="h-5 w-5 rounded-md border border-white/15 bg-cover bg-center"
                style={{
                  backgroundImage: `url(${IMAGE_CATEGORIES.glass[0]})`,
                }}
              />
            ),
          },
        ]}
      />

      {bgType === "solid" && (
        <div className="mt-3 space-y-3">
          <label className="glass-chip flex h-10 cursor-pointer items-center gap-2 rounded-lg px-3">
            <span
              className="h-5 w-5 rounded-md border border-white/20"
              style={{ background: customColor }}
            />
            <span className="text-xs text-[var(--color-muted)]">Custom color</span>
            <span className="ml-auto font-mono text-[11px] text-[var(--color-fg)]/70">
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
        <div className="mt-3 space-y-4">
          {Object.entries(GRADIENT_CATEGORIES).map(([category, gradients]) => (
            <div key={category}>
              <div className="mb-1.5 text-[11px] font-medium capitalize text-[var(--color-muted)]">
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
        <div className="mt-3 space-y-4">
          <button
            type="button"
            onClick={pickCustomImage}
            className="glass-chip flex w-full items-center justify-center gap-2 rounded-lg py-2 text-[11px] font-medium text-[var(--color-muted)] transition hover:text-[var(--color-fg)]"
          >
            <Upload className="h-3.5 w-3.5" />
            Use your own image
          </button>
          {Object.entries(IMAGE_CATEGORIES).map(([category, images]) => (
            <div key={category}>
              <div className="mb-1.5 text-[11px] font-medium capitalize text-[var(--color-muted)]">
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
    </div>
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
    <LiquidSlider
      label="Roundness"
      value={Math.min(frameRoundness, maxRadius)}
      min={0}
      max={Math.max(maxRadius, 1)}
      unit="px"
      onChange={setFrameRoundness}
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
    <aside className="glass flex w-72 shrink-0 flex-col overflow-hidden">
      <div className="p-2 pb-0">
        <div className="glass-inset grid grid-cols-2 gap-1 p-1">
          {(["mockup", "frame"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={cn(
                "rounded-[8px] py-2 text-[11px] font-semibold uppercase tracking-[0.16em] transition-all",
                tab === t
                  ? "bg-white/10 text-[var(--color-fg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                  : "text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-fg)]/80",
              )}
            >
              {t === "mockup" ? "Mockup" : "Frame"}
            </button>
          ))}
        </div>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">
        {tab === "mockup" && (
          <>
            <MagicPresetPanel />

            <div>
              <SectionLabel>Media</SectionLabel>
              <button
                type="button"
                onClick={importImage}
                className="glass-chip group flex w-full items-center gap-3 rounded-xl border-dashed p-3 text-left transition hover:bg-white/8"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--color-accent-soft)] text-[var(--color-accent)] transition group-hover:scale-105">
                  <ImagePlus className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="text-xs font-medium text-[var(--color-fg)]">
                    Import image
                  </div>
                  <div className="text-[10px] text-[var(--color-muted)]">
                    Browse, drop, or paste (Ctrl+V)
                  </div>
                </div>
              </button>
              {screenshot && (
                <div className="mt-1.5 text-right font-mono text-[10px] text-[var(--color-muted)]">
                  {screenshot.width} × {screenshot.height}px
                </div>
              )}
            </div>

            <StyleGrid />

            <LiquidSlider
              label="Padding"
              value={Math.min(padding, maxPadding)}
              min={0}
              max={maxPadding}
              unit="px"
              onChange={setPadding}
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
            <MagicBackgrounds />
          </>
        )}
      </div>
    </aside>
  );
}
