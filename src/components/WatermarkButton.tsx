import { useEffect, useRef, useState } from "react";
import {
  CaretLeft,
  CaretRight,
  ImageSquare,
  Prohibit,
  TextT,
} from "@phosphor-icons/react";
import { PhIcon } from "@/components/ui/icon";
import { Segmented } from "@/components/ui/segmented";
import { SidePopover } from "@/components/ui/side-popover";
import { Slider } from "@/components/ui/slider";
import {
  DEFAULT_WATERMARK,
  WATERMARK_LAYOUTS,
  WATERMARK_POSITIONS,
  WATERMARK_STYLES,
  isWatermarkActive,
} from "@/lib/watermark";
import { cn } from "@/lib/utils";
import { useEditorStore } from "@/stores/editor";
import type { WatermarkLayout, WatermarkPosition, WatermarkTheme } from "@/types";

function LayoutPreview({
  layout,
  text,
  image,
}: {
  layout: WatermarkLayout;
  text: string;
  image: string | null;
}) {
  if (layout === "none") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1 text-[var(--color-muted)]">
        <PhIcon icon={Prohibit} size={18} />
        <span className="text-[9px] font-medium">No watermark</span>
      </div>
    );
  }

  const label = text.trim() || "Watermark";
  const mark = image ? (
    <img src={image} alt="" className="h-5 w-5 rounded object-contain" />
  ) : (
    <div className="flex h-5 w-5 items-center justify-center rounded bg-white/15 text-[var(--color-muted)]">
      <PhIcon icon={ImageSquare} size={12} />
    </div>
  );

  if (layout === "mark") {
    return <div className="flex h-full items-center justify-center">{mark}</div>;
  }

  if (layout === "stack") {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-1">
        {mark}
        <span className="max-w-[90%] truncate text-[10px] font-medium text-white/90">
          {label}
        </span>
      </div>
    );
  }

  return (
    <div className="flex h-full items-center justify-center gap-1.5 px-2">
      {mark}
      <span className="max-w-[70%] truncate text-[10px] font-medium text-white/90">
        {label}
      </span>
    </div>
  );
}

function PositionGrid({
  value,
  onChange,
}: {
  value: WatermarkPosition;
  onChange: (p: WatermarkPosition) => void;
}) {
  return (
    <div className="grid grid-cols-3 gap-0.5 rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)] p-1">
      {WATERMARK_POSITIONS.map((pos) => {
        const active = value === pos;
        return (
          <button
            key={pos}
            type="button"
            title={pos}
            onClick={() => onChange(pos)}
            className={cn(
              "flex aspect-square items-center justify-center rounded-[2px] transition-colors",
              active
                ? "bg-[var(--color-accent)]/25"
                : "hover:bg-white/6",
            )}
          >
            <span
              className={cn(
                "h-1.5 w-1.5 rounded-full",
                active
                  ? "bg-[var(--color-accent)]"
                  : "bg-[var(--color-faint)]",
              )}
            />
          </button>
        );
      })}
    </div>
  );
}

/**
 * Frame-tab watermark control — preview tile + popover with layout, content,
 * style, theme, size, position, and inset (same interaction pattern as Bg effects).
 */
export function WatermarkButton() {
  const watermark = useEditorStore((s) => s.watermark);
  const updateWatermark = useEditorStore((s) => s.updateWatermark);
  const fileRef = useRef<HTMLInputElement>(null);

  const [open, setOpen] = useState(false);
  const [layoutIdx, setLayoutIdx] = useState(0);
  const buttonRef = useRef<HTMLButtonElement>(null);

  const active = isWatermarkActive(watermark);
  const enabled = watermark.layout !== "none";

  useEffect(() => {
    const idx = WATERMARK_LAYOUTS.findIndex((l) => l.id === watermark.layout);
    if (idx >= 0) setLayoutIdx(idx);
  }, [watermark.layout]);

  function selectLayout(idx: number) {
    const layout = WATERMARK_LAYOUTS[idx]?.id ?? "none";
    setLayoutIdx(idx);
    updateWatermark({ layout });
  }

  function onPickImage(file: File | null) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateWatermark({
          image: reader.result,
          layout:
            watermark.layout === "none" ? "inline" : watermark.layout,
        });
      }
    };
    reader.readAsDataURL(file);
  }

  const currentLayout = WATERMARK_LAYOUTS[layoutIdx] ?? WATERMARK_LAYOUTS[0];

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
          className="relative overflow-hidden bg-gradient-to-br from-[#2b3040] to-[#12151f]"
          style={{ aspectRatio: "2.2 / 1" }}
        >
          <LayoutPreview
            layout={watermark.layout === "none" ? "inline" : watermark.layout}
            text={watermark.text}
            image={watermark.image}
          />
          {watermark.layout === "none" && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/25">
              <PhIcon icon={Prohibit} size={16} className="text-white/70" />
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent px-2 pb-1.5 pt-4">
            <span className="text-[10px] font-semibold text-white/95">
              {active ? watermark.text.trim() || "Watermark" : "Off"}
            </span>
          </div>
        </div>
        <div className="truncate px-1 py-0.5 text-center text-[9px] text-[var(--color-muted)] group-hover:text-[var(--color-fg)]">
          Watermark
        </div>
      </button>

      <SidePopover
        open={open}
        onClose={() => setOpen(false)}
        anchorRef={buttonRef}
        width={248}
        maxHeight={560}
        className="overflow-y-auto"
      >
            <div className="space-y-4 p-2.5">
              {/* Layout carousel */}
              <div className="space-y-1.5">
                <div className="relative overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)]">
                  <div
                    className="relative bg-gradient-to-br from-[#3a4258] to-[#161a26]"
                    style={{ aspectRatio: "3 / 1" }}
                  >
                    <LayoutPreview
                      layout={currentLayout.id}
                      text={watermark.text}
                      image={watermark.image}
                    />
                    <div className="absolute inset-y-0 left-0 flex items-center pl-0.5">
                      <button
                        type="button"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/35 text-white/90 hover:bg-black/50 disabled:opacity-30"
                        disabled={layoutIdx <= 0}
                        onClick={() => selectLayout(layoutIdx - 1)}
                      >
                        <PhIcon icon={CaretLeft} size={12} />
                      </button>
                    </div>
                    <div className="absolute inset-y-0 right-0 flex items-center pr-0.5">
                      <button
                        type="button"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-black/35 text-white/90 hover:bg-black/50 disabled:opacity-30"
                        disabled={layoutIdx >= WATERMARK_LAYOUTS.length - 1}
                        onClick={() => selectLayout(layoutIdx + 1)}
                      >
                        <PhIcon icon={CaretRight} size={12} />
                      </button>
                    </div>
                  </div>
                </div>
                <div className="flex justify-center gap-1">
                  {WATERMARK_LAYOUTS.map((l, i) => (
                    <button
                      key={l.id}
                      type="button"
                      aria-label={l.label}
                      onClick={() => selectLayout(i)}
                      className={cn(
                        "h-1 w-1 rounded-full transition-colors",
                        i === layoutIdx
                          ? "bg-[var(--color-accent)]"
                          : "bg-[var(--color-faint)]",
                      )}
                    />
                  ))}
                </div>
              </div>

              {/* Content */}
              <div
                className={cn(
                  "space-y-2",
                  !enabled && "pointer-events-none opacity-40",
                )}
              >
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    title="Upload mark image"
                    onClick={() => fileRef.current?.click()}
                    className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)] hover:border-[var(--color-border-strong)]"
                  >
                    {watermark.image ? (
                      <img
                        src={watermark.image}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <PhIcon
                        icon={ImageSquare}
                        size={16}
                        className="text-[var(--color-muted)]"
                      />
                    )}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/svg+xml"
                    className="hidden"
                    onChange={(e) => {
                      onPickImage(e.target.files?.[0] ?? null);
                      e.target.value = "";
                    }}
                  />
                  <label className="relative min-w-0 flex-1">
                    <PhIcon
                      icon={TextT}
                      size={12}
                      className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 text-[var(--color-faint)]"
                    />
                    <input
                      value={watermark.text}
                      maxLength={25}
                      placeholder="Watermark"
                      disabled={watermark.layout === "mark"}
                      onChange={(e) =>
                        updateWatermark({ text: e.target.value })
                      }
                      className="h-9 w-full rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-[var(--color-inset)] py-1 pl-7 pr-2 text-[12px] text-[var(--color-fg)] outline-none placeholder:text-[var(--color-faint)] focus:border-[var(--color-accent)] disabled:opacity-50"
                    />
                  </label>
                </div>
                {watermark.image && (
                  <button
                    type="button"
                    className="text-[10px] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
                    onClick={() => updateWatermark({ image: null })}
                  >
                    Remove image
                  </button>
                )}
              </div>

              {/* Style */}
              <div
                className={cn(
                  "space-y-2",
                  !enabled && "pointer-events-none opacity-40",
                )}
              >
                <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
                  Style
                </div>
                <div className="grid grid-cols-4 gap-1">
                  {WATERMARK_STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => updateWatermark({ style: s.id })}
                      className={cn(
                        "overflow-hidden rounded-[var(--radius-sm)] border text-left transition-colors",
                        watermark.style === s.id
                          ? "border-[var(--color-accent)] ring-1 ring-[var(--color-accent)]"
                          : "border-[var(--color-border)] hover:border-[var(--color-border-strong)]",
                      )}
                    >
                      <div
                        className="flex items-center justify-center bg-gradient-to-br from-[#3a4258] to-[#161a26] px-1"
                        style={{ aspectRatio: "1" }}
                      >
                        <span
                          className={cn(
                            "text-[8px] font-semibold",
                            s.id === "badge" &&
                              "rounded-full bg-white/90 px-1 py-0.5 text-black/80",
                            s.id === "glass" &&
                              "rounded bg-white/20 px-1 py-0.5 text-white/90 backdrop-blur",
                            s.id === "shadow" &&
                              "text-white drop-shadow-[0_2px_3px_rgba(0,0,0,0.8)]",
                            s.id === "default" && "text-white/90",
                          )}
                        >
                          Aa
                        </span>
                      </div>
                      <div className="truncate px-0.5 py-0.5 text-center text-[8px] text-[var(--color-muted)]">
                        {s.label}
                      </div>
                    </button>
                  ))}
                </div>
                <Segmented<WatermarkTheme>
                  value={watermark.theme}
                  onChange={(theme) => updateWatermark({ theme })}
                  size="sm"
                  options={[
                    { id: "light", label: "Light" },
                    { id: "dark", label: "Dark" },
                  ]}
                />
              </div>

              {/* Size & position */}
              <div
                className={cn(
                  "space-y-2",
                  !enabled && "pointer-events-none opacity-40",
                )}
              >
                <div className="text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--color-faint)]">
                  Size & position
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="space-y-1">
                    <PositionGrid
                      value={watermark.position}
                      onChange={(position) => updateWatermark({ position })}
                    />
                    <div className="text-center text-[8px] text-[var(--color-muted)]">
                      Position
                    </div>
                  </div>
                  <div className="col-span-2 space-y-2">
                    <Slider
                      label="Size"
                      value={watermark.size}
                      min={20}
                      max={120}
                      onChange={(size) => updateWatermark({ size })}
                    />
                    <Slider
                      label="Inset"
                      value={watermark.inset}
                      min={0}
                      max={40}
                      onChange={(inset) => updateWatermark({ inset })}
                    />
                  </div>
                </div>
              </div>

              {enabled && (
                <button
                  type="button"
                  className="w-full text-center text-[10px] text-[var(--color-muted)] hover:text-[var(--color-fg)]"
                  onClick={() =>
                    updateWatermark({ ...DEFAULT_WATERMARK, layout: "none" })
                  }
                >
                  Reset watermark
                </button>
              )}
            </div>
      </SidePopover>
    </>
  );
}
