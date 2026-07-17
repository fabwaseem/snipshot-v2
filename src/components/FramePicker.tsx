import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Plus } from "lucide-react";
import { useEditorStore } from "@/stores/editor";
import { useAppStore } from "@/stores/app";
import { calculateOutputDimensions, cn } from "@/lib/utils";

interface FramePreset {
  name: string;
  width: number;
  height: number;
  ratio: string;
  platform?: string;
}

/** Standard aspect-ratio frames (no platform logo). */
const STANDARD_FRAMES: FramePreset[] = [
  { name: "16:9", width: 1920, height: 1080, ratio: "16:9" },
  { name: "3:2", width: 1920, height: 1280, ratio: "3:2" },
  { name: "4:3", width: 1920, height: 1440, ratio: "4:3" },
  { name: "5:4", width: 1920, height: 1536, ratio: "5:4" },
  { name: "1:1", width: 1920, height: 1920, ratio: "1:1" },
  { name: "4:5", width: 1080, height: 1350, ratio: "4:5" },
  { name: "3:4", width: 1440, height: 1920, ratio: "3:4" },
  { name: "2:3", width: 1280, height: 1920, ratio: "2:3" },
  { name: "9:16", width: 1080, height: 1920, ratio: "9:16" },
];

interface PlatformGroup {
  id: string;
  label: string;
  icon: string;
  frames: FramePreset[];
}

const PLATFORM_GROUPS: PlatformGroup[] = [
  {
    id: "instagram",
    label: "instagram",
    icon: "/icons/socials/instagram.png",
    frames: [
      { name: "Post", width: 1080, height: 1080, ratio: "1:1", platform: "instagram" },
      { name: "Portrait", width: 1080, height: 1350, ratio: "4:5", platform: "instagram" },
      { name: "Story", width: 1080, height: 1920, ratio: "9:16", platform: "instagram" },
    ],
  },
  {
    id: "twitter",
    label: "twitter",
    icon: "/icons/socials/twitter.png",
    frames: [
      { name: "Tweet", width: 1600, height: 900, ratio: "16:9", platform: "twitter" },
      { name: "Cover", width: 1500, height: 500, ratio: "3:1", platform: "twitter" },
    ],
  },
  {
    id: "youtube",
    label: "youTube",
    icon: "/icons/socials/youtube.png",
    frames: [
      { name: "Banner", width: 2560, height: 1440, ratio: "16:9", platform: "youtube" },
      { name: "Thumbnail", width: 1280, height: 720, ratio: "16:9", platform: "youtube" },
      { name: "Video", width: 1920, height: 1080, ratio: "16:9", platform: "youtube" },
    ],
  },
  {
    id: "pinterest",
    label: "pinterest",
    icon: "/icons/socials/pinterest.png",
    frames: [
      { name: "Long", width: 1000, height: 2100, ratio: "10:21", platform: "pinterest" },
      { name: "Optimal", width: 1000, height: 1500, ratio: "2:3", platform: "pinterest" },
      { name: "Square", width: 1000, height: 1000, ratio: "1:1", platform: "pinterest" },
    ],
  },
  {
    id: "dribbble",
    label: "dribbble",
    icon: "/icons/socials/dribbble.png",
    frames: [
      { name: "Shot", width: 1600, height: 1200, ratio: "4:3", platform: "dribbble" },
    ],
  },
  {
    id: "appstore",
    label: "appstore",
    icon: "/icons/socials/appstore.png",
    frames: [
      { name: 'iPhone 6.5"', width: 1284, height: 2778, ratio: "1284:2778", platform: "appstore" },
      { name: 'iPhone 5.5"', width: 1242, height: 2208, ratio: "1242:2208", platform: "appstore" },
      { name: 'iPad Pro 12.9"', width: 2048, height: 2732, ratio: "2048:2732", platform: "appstore" },
      { name: 'iPhone 6.5" landscape', width: 2778, height: 1284, ratio: "2778:1284", platform: "appstore" },
      { name: 'iPhone 5.5" landscape', width: 2208, height: 1242, ratio: "2208:1242", platform: "appstore" },
      { name: 'iPad Pro 12.9" landscape', width: 2732, height: 2048, ratio: "2732:2048", platform: "appstore" },
      { name: "Mac", width: 2880, height: 1800, ratio: "16:10", platform: "appstore" },
    ],
  },
];

function ratioCss(ratio: string): string {
  const [w, h] = ratio.split(":").map(Number);
  if (!w || !h) return "1 / 1";
  return `${w} / ${h}`;
}

function findMatchingPreset(
  width: number,
  height: number,
): { label: string; ratio: string; platform?: string } | null {
  for (const f of STANDARD_FRAMES) {
    if (f.width === width && f.height === height) {
      return { label: "default", ratio: f.ratio };
    }
  }
  for (const g of PLATFORM_GROUPS) {
    for (const f of g.frames) {
      if (f.width === width && f.height === height) {
        return { label: g.label, ratio: `${f.name} ${f.ratio}`, platform: g.id };
      }
    }
  }
  return null;
}

function FrameIcon({
  ratio,
  active,
  logo,
  size = 40,
}: {
  ratio: string;
  active?: boolean;
  logo?: string;
  size?: number;
}) {
  const [aw, ah] = ratio.split(":").map(Number);
  const landscape = aw >= ah;
  const box = size;
  return (
    <div
      className={cn(
        "flex items-center justify-center rounded-md border transition-all",
        active
          ? "border-white/55 bg-white/10"
          : "border-white/12 bg-white/[0.04] hover:border-white/25",
      )}
      style={{ width: box, height: box }}
    >
      <div
        className={cn(
          "relative flex items-center justify-center overflow-hidden rounded-[3px]",
          active ? "bg-white/20" : "bg-white/10",
        )}
        style={{
          aspectRatio: ratioCss(ratio),
          width: landscape ? "78%" : undefined,
          height: landscape ? undefined : "78%",
          maxWidth: "78%",
          maxHeight: "78%",
        }}
      >
        {logo && (
          <img
            src={logo}
            alt=""
            className="h-[55%] w-[55%] object-contain opacity-90"
            draggable={false}
          />
        )}
      </div>
    </div>
  );
}

export function FramePicker() {
  const screenshot = useAppStore((s) => s.screenshot);
  const outputRatio = useEditorStore((s) => s.outputRatio);
  const customDimensions = useEditorStore((s) => s.customDimensions);
  const setCustomDimensions = useEditorStore((s) => s.setCustomDimensions);
  const padding = useEditorStore((s) => s.padding);

  const [open, setOpen] = useState(false);
  const [w, setW] = useState("");
  const [h, setH] = useState("");
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0, width: 320 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const dims = screenshot
    ? calculateOutputDimensions(
        screenshot.width,
        screenshot.height,
        padding,
        outputRatio,
        customDimensions,
      )
    : customDimensions
      ? { totalWidth: customDimensions.width, totalHeight: customDimensions.height }
      : { totalWidth: 1920, totalHeight: 1080 };

  const matched = customDimensions
    ? findMatchingPreset(customDimensions.width, customDimensions.height)
    : outputRatio !== "auto"
      ? { label: "default", ratio: outputRatio }
      : { label: "auto", ratio: "auto" };

  const triggerTitle = (() => {
    if (!matched) {
      return customDimensions
        ? `Custom ${customDimensions.width}×${customDimensions.height}`
        : "Auto";
    }
    if (matched.label === "auto") return "Auto";
    if (matched.label === "default") return `default ${matched.ratio}`;
    return `${matched.label} ${matched.ratio}`;
  })();

  const triggerRatio =
    matched?.ratio && matched.ratio !== "auto"
      ? matched.ratio.includes(" ")
        ? matched.ratio.split(" ").pop()!
        : matched.ratio
      : customDimensions
        ? `${customDimensions.width}:${customDimensions.height}`
        : `${dims.totalWidth}:${dims.totalHeight}`;

  useEffect(() => {
    if (customDimensions) {
      setW(String(customDimensions.width));
      setH(String(customDimensions.height));
    }
  }, [customDimensions]);

  useEffect(() => {
    if (!open || !buttonRef.current) return;
    const rect = buttonRef.current.getBoundingClientRect();
    const width = 320;
    let left = rect.left;
    if (left + width > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - width - 12);
    }
    setMenuPos({ top: rect.bottom + 6, left, width });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || buttonRef.current?.contains(t)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function applyCustom(e?: React.FormEvent) {
    e?.preventDefault();
    const width = parseInt(w, 10);
    const height = parseInt(h, 10);
    if (width >= 128 && height >= 128 && width <= 7680 && height <= 7680) {
      setCustomDimensions({ width, height });
      setOpen(false);
    }
  }

  function pickStandard(frame: FramePreset) {
    setCustomDimensions({ width: frame.width, height: frame.height });
    setW(String(frame.width));
    setH(String(frame.height));
    setOpen(false);
  }

  function pickPlatform(frame: FramePreset) {
    setCustomDimensions({ width: frame.width, height: frame.height });
    setW(String(frame.width));
    setH(String(frame.height));
    setOpen(false);
  }

  const canSet =
    Number(w) >= 128 &&
    Number(h) >= 128 &&
    Number(w) <= 7680 &&
    Number(h) <= 7680;

  const isActiveSize = (width: number, height: number) =>
    customDimensions?.width === width && customDimensions?.height === height;

  return (
    <div>
      <div className="mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--color-muted)]">
        Size
      </div>

      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="glass-chip flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition hover:bg-white/8"
      >
        <FrameIcon ratio={triggerRatio} active size={36} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[12px] font-medium text-[var(--color-fg)]">
            {triggerTitle}
          </div>
          <div className="font-mono text-[10px] text-[var(--color-muted)]">
            {dims.totalWidth} × {dims.totalHeight}
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-[var(--color-muted)] transition-transform",
            open && "rotate-180",
          )}
        />
      </button>

      {open &&
        createPortal(
          <div
            ref={menuRef}
            className="glass-strong fixed z-[99999] overflow-hidden rounded-2xl"
            style={{
              top: menuPos.top,
              left: menuPos.left,
              width: menuPos.width,
              maxHeight: "min(70vh, 560px)",
            }}
          >
            <div className="max-h-[min(70vh,560px)] overflow-y-auto">
              {/* Custom size */}
              <form
                onSubmit={applyCustom}
                className="relative flex items-center gap-1.5 border-b border-white/[0.08] p-2.5"
              >
                <label className="glass-inset flex h-9 flex-1 items-center gap-1.5 rounded-lg px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                    W
                  </span>
                  <input
                    type="number"
                    min={128}
                    max={7680}
                    value={w}
                    onChange={(e) => setW(e.target.value)}
                    placeholder="1920"
                    className="no-spin w-full bg-transparent font-mono text-xs text-[var(--color-fg)] outline-none placeholder:text-[var(--color-muted)]/50"
                  />
                </label>
                <label className="glass-inset flex h-9 flex-1 items-center gap-1.5 rounded-lg px-2">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                    H
                  </span>
                  <input
                    type="number"
                    min={128}
                    max={7680}
                    value={h}
                    onChange={(e) => setH(e.target.value)}
                    placeholder="1440"
                    className="no-spin w-full bg-transparent font-mono text-xs text-[var(--color-fg)] outline-none placeholder:text-[var(--color-muted)]/50"
                  />
                </label>
                <button
                  type="submit"
                  disabled={!canSet}
                  className={cn(
                    "flex h-9 items-center gap-1 rounded-lg px-3 text-xs font-semibold transition",
                    canSet
                      ? "bg-[var(--color-accent)] text-[var(--color-accent-ink)] hover:brightness-110"
                      : "bg-white/8 text-[var(--color-muted)] opacity-50",
                  )}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Set
                </button>
              </form>

              {/* Standard ratios */}
              <section className="border-b border-white/[0.08] p-2.5">
                <div className="grid grid-cols-3 gap-1.5">
                  {STANDARD_FRAMES.map((frame) => {
                    const active = isActiveSize(frame.width, frame.height);
                    return (
                      <button
                        key={frame.ratio}
                        type="button"
                        onClick={() => pickStandard(frame)}
                        className="flex flex-col items-center gap-1.5 rounded-lg p-1.5 transition hover:bg-white/5"
                      >
                        <FrameIcon ratio={frame.ratio} active={active} size={52} />
                        <span
                          className={cn(
                            "text-[10px] font-medium",
                            active
                              ? "text-[var(--color-fg)]"
                              : "text-[var(--color-muted)]",
                          )}
                        >
                          {frame.ratio}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Platform presets */}
              {PLATFORM_GROUPS.map((group) => (
                <section
                  key={group.id}
                  className="border-b border-white/[0.08] p-2.5 last:border-b-0"
                >
                  <div className="mb-2 flex items-center gap-2">
                    <img
                      src={group.icon}
                      alt=""
                      className="h-4 w-4 object-contain"
                      draggable={false}
                    />
                    <h5 className="text-[11px] font-semibold capitalize tracking-wide text-[var(--color-fg)]/90">
                      {group.label}
                    </h5>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {group.frames.map((frame) => {
                      const active = isActiveSize(frame.width, frame.height);
                      return (
                        <button
                          key={`${group.id}-${frame.name}-${frame.width}x${frame.height}`}
                          type="button"
                          onClick={() => pickPlatform(frame)}
                          className="flex flex-col items-center gap-1 rounded-lg p-1.5 transition hover:bg-white/5"
                          title={`${frame.width} × ${frame.height}`}
                        >
                          <FrameIcon
                            ratio={frame.ratio}
                            active={active}
                            logo={group.icon}
                            size={52}
                          />
                          <div className="min-w-0 text-center">
                            <p className="truncate text-[10px] text-[var(--color-fg)]/85">
                              {frame.name.replace(/ landscape$/, "")}
                            </p>
                            <p className="text-[9px] text-[var(--color-muted)]">
                              {frame.ratio}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              ))}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
