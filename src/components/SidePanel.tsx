import { useState } from "react";
import { ChevronDown, ImagePlus } from "lucide-react";
import { LiquidSlider } from "@/components/ui/slider";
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
import { cn } from "@/lib/utils";
import type { CaptureResult } from "@/types";

// ---------- Size presets ----------

interface SizePreset {
  name: string;
  width: number;
  height: number;
  ratio: string;
  category: string;
}

const SIZE_PRESETS: SizePreset[] = [
  { name: "Post", width: 1080, height: 1080, ratio: "1:1", category: "instagram" },
  { name: "Portrait", width: 1080, height: 1350, ratio: "4:5", category: "instagram" },
  { name: "Story", width: 1080, height: 1920, ratio: "9:16", category: "instagram" },
  { name: "Reel", width: 1080, height: 1920, ratio: "9:16", category: "instagram" },
  { name: "Post", width: 1200, height: 675, ratio: "16:9", category: "twitter" },
  { name: "Card", width: 1200, height: 628, ratio: "1.91:1", category: "twitter" },
  { name: "Post", width: 1200, height: 630, ratio: "1.91:1", category: "facebook" },
  { name: "Story", width: 1080, height: 1920, ratio: "9:16", category: "facebook" },
  { name: "Post", width: 1200, height: 627, ratio: "1.91:1", category: "linkedin" },
  { name: "Cover", width: 1584, height: 396, ratio: "4:1", category: "linkedin" },
  { name: "Thumbnail", width: 1280, height: 720, ratio: "16:9", category: "youtube" },
  { name: "Channel art", width: 2560, height: 1440, ratio: "16:9", category: "youtube" },
  { name: "Video", width: 1080, height: 1920, ratio: "9:16", category: "tiktok" },
  { name: "16:9", width: 1920, height: 1080, ratio: "16:9", category: "standard" },
  { name: "4:3", width: 1920, height: 1440, ratio: "4:3", category: "standard" },
  { name: "3:2", width: 1920, height: 1280, ratio: "3:2", category: "standard" },
  { name: "1:1", width: 1920, height: 1920, ratio: "1:1", category: "standard" },
  { name: "9:16", width: 1080, height: 1920, ratio: "9:16", category: "standard" },
  { name: "3:4", width: 1440, height: 1920, ratio: "3:4", category: "standard" },
];

const SIZE_CATEGORIES = [
  { id: "standard", label: "Std" },
  { id: "instagram", label: "IG" },
  { id: "twitter", label: "X" },
  { id: "facebook", label: "FB" },
  { id: "linkedin", label: "LI" },
  { id: "youtube", label: "YT" },
  { id: "tiktok", label: "TT" },
];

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

// ---------- Size section ----------

function SizeSection() {
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const setOutputRatio = useEditorStore((s) => s.setOutputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);
  const setCustomDimensions = useEditorStore((s) => s.setCustomDimensions);
  const [category, setCategory] = useState("standard");
  const [w, setW] = useState("");
  const [h, setH] = useState("");

  const ratios = ["auto", "1:1", "4:3", "16:9", "9:16", "3:4"] as const;
  const presets = SIZE_PRESETS.filter((p) => p.category === category);

  function applyCustom() {
    const width = parseInt(w, 10);
    const height = parseInt(h, 10);
    if (width > 0 && height > 0) {
      setCustomDimensions({ width, height });
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <SectionLabel>Aspect ratio</SectionLabel>
        <div className="glass-inset grid grid-cols-6 gap-1 p-1">
          {ratios.map((r) => {
            const active = !customDimensions && outputRatio === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setOutputRatio(r)}
                className={cn(
                  "rounded-[8px] py-1.5 text-[10px] font-medium transition-all",
                  active
                    ? "bg-white/10 text-[var(--color-fg)] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                    : "text-[var(--color-muted)] hover:bg-white/5 hover:text-[var(--color-fg)]/80",
                )}
              >
                {r === "auto" ? "Auto" : r}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <SectionLabel>Custom size</SectionLabel>
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            className="no-spin glass-chip h-9 w-full rounded-lg px-2.5 text-center font-mono text-xs text-[var(--color-fg)] outline-none placeholder:text-[var(--color-muted)]/60 focus:border-[var(--color-accent)]/50"
            placeholder="Width"
            value={w}
            onChange={(e) => setW(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyCustom()}
          />
          <span className="text-[10px] text-[var(--color-muted)]">×</span>
          <input
            type="number"
            className="no-spin glass-chip h-9 w-full rounded-lg px-2.5 text-center font-mono text-xs text-[var(--color-fg)] outline-none placeholder:text-[var(--color-muted)]/60 focus:border-[var(--color-accent)]/50"
            placeholder="Height"
            value={h}
            onChange={(e) => setH(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && applyCustom()}
          />
          <button
            type="button"
            onClick={applyCustom}
            className="h-9 shrink-0 rounded-lg bg-[var(--color-accent)] px-3 text-xs font-semibold text-[var(--color-accent-ink)] transition hover:brightness-110"
          >
            Set
          </button>
        </div>
        {customDimensions && (
          <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--color-muted)]">
            <span className="font-mono">
              {customDimensions.width} × {customDimensions.height}
            </span>
            <button
              type="button"
              className="text-[var(--color-accent)] hover:underline"
              onClick={() => setCustomDimensions(null)}
            >
              Clear
            </button>
          </div>
        )}
      </div>

      <div>
        <SectionLabel>Presets</SectionLabel>
        <div className="mb-2 flex gap-1 overflow-x-auto pb-1">
          {SIZE_CATEGORIES.map((c) => {
            const active = category === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={cn(
                  "flex shrink-0 items-center rounded-lg px-2.5 py-1.5 text-[10px] font-semibold tracking-wide transition",
                  active
                    ? "bg-[var(--color-accent-soft)] text-[var(--color-accent-2)]"
                    : "glass-chip text-[var(--color-muted)] hover:text-[var(--color-fg)]",
                )}
                title={c.id}
              >
                {c.label}
              </button>
            );
          })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {presets.map((p, i) => {
            const active =
              customDimensions?.width === p.width && customDimensions?.height === p.height;
            const aspect = p.width / p.height;
            const previewW = aspect >= 1 ? 34 : 34 * aspect;
            const previewH = aspect >= 1 ? 34 / aspect : 34;
            return (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setCustomDimensions({ width: p.width, height: p.height });
                  setW(String(p.width));
                  setH(String(p.height));
                }}
                className={cn(
                  "glass-chip flex items-center gap-2.5 rounded-lg p-2 text-left transition hover:bg-white/8",
                  active && "ring-1 ring-[var(--color-accent)]",
                )}
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center">
                  <div
                    className="rounded-[3px] border border-white/25 bg-white/10"
                    style={{ width: previewW, height: Math.max(previewH, 6) }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-[11px] font-medium text-[var(--color-fg)]">
                    {p.name}
                  </div>
                  <div className="font-mono text-[9px] text-[var(--color-muted)]">
                    {p.width}×{p.height}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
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
  const shadowSize = useEditorStore((s) => s.shadowSize);
  const setShadowSize = useEditorStore((s) => s.setShadowSize);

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

            <LiquidSlider
              label="Padding"
              value={Math.min(padding, maxPadding)}
              min={0}
              max={maxPadding}
              unit="px"
              onChange={setPadding}
            />

            <BorderPresets />

            <LiquidSlider
              label="Shadow"
              value={shadowSize}
              min={0}
              max={100}
              onChange={setShadowSize}
            />
          </>
        )}

        {tab === "frame" && (
          <>
            <SizeSection />
            <BackgroundPicker />
          </>
        )}
      </div>
    </aside>
  );
}
