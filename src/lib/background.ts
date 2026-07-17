export type BackgroundType = "transparent" | "solid" | "gradient" | "image";

export function detectBackgroundType(value: string): BackgroundType {
  if (value === "transparent") return "transparent";
  if (value.startsWith("url(")) return "image";
  if (value.startsWith("linear-gradient")) return "gradient";
  return "solid";
}

export function imageUrlFromBackground(value: string): string | null {
  const m = value.match(/^url\((.*)\)$/);
  return m ? m[1].replace(/^['"]|['"]$/g, "") : null;
}

export interface ParsedGradient {
  angleDeg: number;
  stops: { color: string; offset: number }[];
}

/**
 * Parses the subset of CSS linear-gradient syntax used by our presets:
 * `linear-gradient(<angle>deg, color [pos%], color [pos%], ...)`.
 * Missing stop positions are distributed evenly.
 */
export function parseLinearGradient(value: string): ParsedGradient | null {
  const m = value.match(/^linear-gradient\((.*)\)$/s);
  if (!m) return null;

  // Split on top-level commas (colors like rgb(...) contain commas).
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of m[1]) {
    if (ch === "(") depth++;
    if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  if (parts.length < 2) return null;

  let angleDeg = 180; // CSS default: "to bottom"
  let stopParts = parts;
  const angleMatch = parts[0].match(/^(-?\d+(?:\.\d+)?)deg$/);
  if (angleMatch) {
    angleDeg = Number(angleMatch[1]);
    stopParts = parts.slice(1);
  } else if (parts[0].startsWith("to ")) {
    const dirs: Record<string, number> = {
      "to top": 0,
      "to right": 90,
      "to bottom": 180,
      "to left": 270,
      "to top right": 45,
      "to right top": 45,
      "to bottom right": 135,
      "to right bottom": 135,
      "to bottom left": 225,
      "to left bottom": 225,
      "to top left": 315,
      "to left top": 315,
    };
    angleDeg = dirs[parts[0]] ?? 180;
    stopParts = parts.slice(1);
  }

  const raw = stopParts.map((p) => {
    const posMatch = p.match(/\s(\d+(?:\.\d+)?)%\s*$/);
    const color = posMatch ? p.slice(0, posMatch.index).trim() : p.trim();
    const offset = posMatch ? Number(posMatch[1]) / 100 : null;
    return { color, offset };
  });
  if (raw.length < 2) return null;

  // Fill missing offsets: endpoints default to 0/1, interiors interpolate.
  if (raw[0].offset === null) raw[0].offset = 0;
  if (raw[raw.length - 1].offset === null) raw[raw.length - 1].offset = 1;
  for (let i = 1; i < raw.length - 1; i++) {
    if (raw[i].offset !== null) continue;
    let j = i;
    while (raw[j].offset === null) j++;
    const prev = raw[i - 1].offset as number;
    const next = raw[j].offset as number;
    const span = j - (i - 1);
    for (let k = i; k < j; k++) {
      raw[k].offset = prev + ((next - prev) * (k - (i - 1))) / span;
    }
  }

  return {
    angleDeg,
    stops: raw.map((r) => ({ color: r.color, offset: r.offset as number })),
  };
}

/**
 * Converts a CSS gradient angle into Konva start/end points for a canvas of
 * the given size (CSS: 0deg = to top, clockwise).
 */
export function gradientPoints(angleDeg: number, w: number, h: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const dx = Math.cos(rad);
  const dy = Math.sin(rad);
  const half = (Math.abs(w * dx) + Math.abs(h * dy)) / 2;
  const cx = w / 2;
  const cy = h / 2;
  return {
    start: { x: cx - dx * half, y: cy - dy * half },
    end: { x: cx + dx * half, y: cy + dy * half },
  };
}

/** Konva flat colorStops array: [offset, color, offset, color, ...] */
export function konvaColorStops(g: ParsedGradient): (number | string)[] {
  const out: (number | string)[] = [];
  for (const s of g.stops) {
    out.push(s.offset, s.color);
  }
  return out;
}

// ---------- Presets (ported from Snipshot v1) ----------

export const SOLID_COLORS = [
  "#f8f9fa", "#dee2e6", "#adb5bd", "#495057", "#212529", "#151617",
  "#ff5962", "#ff924c", "#ffca3a", "#c5ca30", "#8ac926", "#3fc95d",
  "#ffadad", "#ffc2a9", "#ffd6a5", "#fdffb6", "#caffbf", "#c3ffd0",
  "#36949d", "#1982c4", "#4267ac", "#565aa0", "#6a4c93", "#ee4b86",
  "#b4fbdf", "#aae0ef", "#a0c4ff", "#bdb2ff", "#ffc6ff", "#ffc7ec",
];

export const GRADIENT_CATEGORIES: Record<string, string[]> = {
  vibrant: [
    "linear-gradient(140deg, #ff6432 12.8%, #ff0065 43.52%, #7b2eff 84.34%)",
    "linear-gradient(140deg, #f4e5f0, #e536ab, #5c03bc, #0e0725)",
    "linear-gradient(135deg, #eeddf3, #ee92b1, #6330b4)",
    "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
    "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
    "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
    "linear-gradient(135deg, #fa709a 0%, #fee140 100%)",
    "linear-gradient(135deg, #30cfd0 0%, #330867 100%)",
    "linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)",
    "linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)",
    "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
    "linear-gradient(135deg, #ff6b6b 0%, #ee5a6f 100%)",
  ],
  pastel: [
    "linear-gradient(113.96deg, #45bee8 13.54%, #d6a1ac 50%, #e88c5d 85.42%)",
    "linear-gradient(113.96deg, #45e99f 11.98%, #d5a89b 50%, #e84698 85.42%)",
    "linear-gradient(113.96deg, #45dfe8 11.98%, #d3aaaf 50%, #e86764 85.42%)",
    "linear-gradient(293.96deg, #a0e97d 11.46%, #a9cbb1 50%, #c080e8 88.54%)",
    "linear-gradient(135deg, #d7ebeb, #f4afe9, #9d7ef3)",
    "linear-gradient(135deg, #ffeaa7 0%, #fab1a0 100%)",
    "linear-gradient(135deg, #a8caba 0%, #5d4e75 100%)",
    "linear-gradient(135deg, #ffd89b 0%, #19547b 100%)",
    "linear-gradient(135deg, #89f7fe 0%, #66a6ff 100%)",
    "linear-gradient(135deg, #fbc2eb 0%, #a6c1ee 100%)",
  ],
  dark: [
    "linear-gradient(135deg, #303030, #101010)",
    "linear-gradient(-45deg, #3d4e81 0%, #5753c9 48%, #6e7ff3 100%)",
    "linear-gradient(-45deg, #505285 0%, #585e92 12%, #65689f 25%, #7474b0 37%, #7e7ebb 50%, #8389c7 62%, #9795d4 75%, #a2a1dc 87%, #b5aee4 100%)",
    "linear-gradient(135deg, #0c0c0c 0%, #2d3436 100%)",
    "linear-gradient(135deg, #232526 0%, #414345 100%)",
    "linear-gradient(135deg, #1e3c72 0%, #2a5298 100%)",
    "linear-gradient(135deg, #2c3e50 0%, #34495e 100%)",
    "linear-gradient(135deg, #16222a 0%, #3a6073 100%)",
    "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
    "linear-gradient(135deg, #141e30 0%, #243b55 100%)",
  ],
  cool: [
    "linear-gradient(135deg, #0acffe, #4956ff)",
    "linear-gradient(-45deg, #727a9a, #d8dbe9)",
    "linear-gradient(135deg, #81ecec 0%, #74b9ff 100%)",
    "linear-gradient(135deg, #74b9ff 0%, #0984e3 100%)",
    "linear-gradient(135deg, #0984e3 0%, #2d3436 100%)",
    "linear-gradient(135deg, #00c9ff 0%, #92fe9d 100%)",
    "linear-gradient(135deg, #0093e5 0%, #80d0c7 100%)",
    "linear-gradient(135deg, #4158d0 0%, #c850c0 100%)",
    "linear-gradient(135deg, #8bc6ec 0%, #9599e2 100%)",
    "linear-gradient(135deg, #21d4fd 0%, #b721ff 100%)",
  ],
  warm: [
    "linear-gradient(135deg, #c6ffdd, #fbd786, #f7797d)",
    "linear-gradient(135deg, #f8d081, #ee8144)",
    "linear-gradient(-45deg, #f83600 0%, #f9d423 100%)",
    "linear-gradient(135deg, #fad961 0%, #f76b1c 100%)",
    "linear-gradient(135deg, #ff7e5f 0%, #feb47b 100%)",
    "linear-gradient(135deg, #ff9a56 0%, #ff6a88 100%)",
    "linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)",
    "linear-gradient(135deg, #ffd89b 0%, #19547b 100%)",
    "linear-gradient(135deg, #ff6b6b 0%, #feca57 100%)",
  ],
  nature: [
    "linear-gradient(135deg, #d4fc79, #96e6a1)",
    "linear-gradient(135deg, #43e97b, #38f9d7)",
    "linear-gradient(135deg, #f9f047, #0fd850)",
    "linear-gradient(135deg, #a8e6cf 0%, #dcedc1 100%)",
    "linear-gradient(135deg, #11998e 0%, #38ef7d 100%)",
    "linear-gradient(135deg, #0ba360 0%, #3cba92 100%)",
    "linear-gradient(135deg, #134e5e 0%, #71b280 100%)",
    "linear-gradient(135deg, #56ab2f 0%, #a8e063 100%)",
    "linear-gradient(135deg, #2ecc71 0%, #27ae60 100%)",
    "linear-gradient(135deg, #52c234 0%, #061700 100%)",
  ],
};

export const IMAGE_CATEGORIES: Record<string, string[]> = {
  glass: [
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-1.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-2.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-3.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-4.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-5.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-6.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-7.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-8.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-9.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-10.jpg",
    "https://shots.so/display-assets/backgrounds/paper-glass/preview/glass-11.jpg",
  ],
  cosmic: [
    "https://assets.shots.so/preview/cosmic/1.jpg",
    "https://assets.shots.so/preview/cosmic/2.jpg",
    "https://assets.shots.so/preview/cosmic/3.jpg",
    "https://assets.shots.so/preview/cosmic/4.jpg",
    "https://assets.shots.so/preview/cosmic/5.jpg",
    "https://assets.shots.so/preview/cosmic/6.jpg",
    "https://assets.shots.so/preview/cosmic/7.jpg",
    "https://assets.shots.so/preview/cosmic/8.jpg",
    "https://assets.shots.so/preview/cosmic/9.jpg",
    "https://assets.shots.so/preview/cosmic/10.jpg",
  ],
  mystic: [
    "https://assets.shots.so/mystic-gradients/preview/9.jpg",
    "https://assets.shots.so/mystic-gradients/preview/10.jpg",
    "https://assets.shots.so/mystic-gradients/preview/11.jpg",
    "https://assets.shots.so/mystic-gradients/preview/12.jpg",
    "https://assets.shots.so/mystic-gradients/preview/13.jpg",
    "https://assets.shots.so/mystic-gradients/preview/14.jpg",
    "https://assets.shots.so/mystic-gradients/preview/1.jpg",
    "https://assets.shots.so/mystic-gradients/preview/2.jpg",
    "https://assets.shots.so/mystic-gradients/preview/3.jpg",
    "https://assets.shots.so/mystic-gradients/preview/4.jpg",
    "https://assets.shots.so/mystic-gradients/preview/5.jpg",
    "https://assets.shots.so/mystic-gradients/preview/6.jpg",
    "https://assets.shots.so/mystic-gradients/preview/7.jpg",
    "https://assets.shots.so/mystic-gradients/preview/8.jpg",
    "https://assets.shots.so/mystic-gradients/preview/15.jpg",
  ],
  desktop: [
    "https://shots.so/display-assets/backgrounds/desktop/preview/tahoe-light.jpg",
    "https://shots.so/display-assets/backgrounds/desktop/preview/tahoe-dark.jpg",
    "https://shots.so/display-assets/backgrounds/desktop/preview/tahoe-landscape-day.jpg",
    "https://shots.so/display-assets/backgrounds/desktop/preview/tahoe-landscape-night.jpg",
    "https://assets.shots.so/preview/desktop/sequoia-light.jpeg",
    "https://assets.shots.so/preview/desktop/sonoma-light.jpg",
    "https://assets.shots.so/preview/desktop/ventura-light.jpg",
    "https://assets.shots.so/preview/desktop/sequoia-dark.jpeg",
    "https://assets.shots.so/preview/desktop/sonoma-dark.jpg",
    "https://assets.shots.so/preview/desktop/ventura-dark.jpg",
    "https://assets.shots.so/preview/desktop/monterey-light.jpg",
    "https://assets.shots.so/preview/desktop/bigsur-light.jpg",
    "https://assets.shots.so/preview/desktop/mojave-light.jpg",
    "https://assets.shots.so/preview/desktop/monterey-dark.jpg",
    "https://assets.shots.so/preview/desktop/bigsur-dark.jpg",
    "https://assets.shots.so/preview/desktop/mojave-dark.jpg",
    "https://assets.shots.so/preview/desktop/2.jpg",
    "https://assets.shots.so/preview/desktop/3.jpg",
    "https://assets.shots.so/preview/desktop/4.jpg",
    "https://assets.shots.so/preview/desktop/5.jpg",
    "https://assets.shots.so/preview/desktop/6.jpg",
    "https://assets.shots.so/preview/desktop/7.jpg",
    "https://assets.shots.so/preview/desktop/8.jpg",
    "https://assets.shots.so/preview/desktop/9.jpg",
    "https://assets.shots.so/preview/desktop/10.jpg",
    "https://assets.shots.so/preview/desktop/11.jpg",
    "https://assets.shots.so/preview/desktop/12.jpg",
  ],
  abstract: [
    "https://images.unsplash.com/photo-1687042277425-89b414406d3a?q=80&w=160&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1687042277586-971369d3d241?q=80&w=160&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1620121684840-edffcfc4b878?q=80&w=160&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1687392946855-8e35efa25ad7?q=80&w=160&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1620121692029-d088224ddc74?q=80&w=160&auto=format&fit=crop",
    "https://images.unsplash.com/photo-1655841439659-0afc60676b70?q=80&w=160&auto=format&fit=crop",
    "https://assets.shots.so/preview/abstract/1.jpg",
    "https://assets.shots.so/preview/abstract/16.jpg",
    "https://assets.shots.so/preview/abstract/12.jpg",
    "https://assets.shots.so/preview/abstract/2.jpg",
    "https://assets.shots.so/preview/abstract/19.jpg",
    "https://assets.shots.so/preview/abstract/18.jpg",
    "https://assets.shots.so/preview/abstract/3.jpg",
    "https://assets.shots.so/preview/abstract/4.jpg",
    "https://assets.shots.so/preview/abstract/5.jpg",
    "https://assets.shots.so/preview/abstract/6.jpg",
    "https://assets.shots.so/preview/abstract/7.jpg",
    "https://assets.shots.so/preview/abstract/8.jpg",
  ],
  earth: [
    "https://images.unsplash.com/photo-1482976818992-9487ee04f08b?auto=format&fit=crop&w=160&q=80",
    "https://images.unsplash.com/photo-1554147090-e1221a04a025?auto=format&fit=crop&w=160&q=80",
    "https://images.unsplash.com/photo-1499988921418-b7df40ff03f9?auto=format&fit=crop&w=160&q=80",
    "https://images.unsplash.com/photo-1490358930084-2d26f21dc211?auto=format&fit=crop&w=160&q=80",
    "https://images.unsplash.com/photo-1511860810434-a92f84c6f01e?auto=format&fit=crop&w=160&q=80",
    "https://images.unsplash.com/photo-1554110397-9bac083977c6?auto=format&fit=crop&w=160&q=80",
    "https://assets.shots.so/preview/earth/1.jpg",
    "https://assets.shots.so/preview/earth/2.jpg",
    "https://assets.shots.so/preview/earth/3.jpg",
    "https://assets.shots.so/preview/earth/4.jpg",
    "https://assets.shots.so/preview/earth/5.jpg",
    "https://assets.shots.so/preview/earth/6.jpg",
  ],
  radiant: [
    "https://assets.shots.so/preview/radiant/1.jpg",
    "https://assets.shots.so/preview/radiant/2.jpg",
    "https://assets.shots.so/preview/radiant/3.jpg",
    "https://assets.shots.so/preview/radiant/4.jpg",
    "https://assets.shots.so/preview/radiant/5.jpg",
    "https://assets.shots.so/preview/radiant/6.jpg",
    "https://assets.shots.so/preview/radiant/7.jpg",
    "https://assets.shots.so/preview/radiant/8.jpg",
    "https://assets.shots.so/preview/radiant/9.jpg",
    "https://assets.shots.so/preview/radiant/10.jpg",
    "https://assets.shots.so/preview/radiant/11.jpg",
    "https://assets.shots.so/preview/radiant/12.jpg",
  ],
};

/** Preview URL -> full-resolution URL. */
export function getOriginalImageUrl(previewUrl: string): string {
  if (previewUrl.includes("images.unsplash.com")) {
    try {
      const url = new URL(previewUrl);
      url.searchParams.delete("w");
      url.searchParams.delete("h");
      url.searchParams.delete("fit");
      url.searchParams.delete("crop");
      return url.toString();
    } catch {
      return previewUrl;
    }
  }
  if (previewUrl.includes("assets.shots.so/preview") || previewUrl.includes("shots.so/display-assets")) {
    return previewUrl.replace("/preview/", "/original/");
  }
  return previewUrl;
}
