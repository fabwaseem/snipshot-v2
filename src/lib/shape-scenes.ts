/**
 * 3D shape scene packs + layouts (ported from shots.so placements).
 * Shapes with zIndex < 0 sit behind the mockup; zIndex > 0 sit in front.
 */

export const SHAPE_PACKS = [
  "glass-blue",
  "glass-pink",
  "plushy",
  "metal-gradient-dark",
  "metal-gradient-light",
  "inflatable",
  "metal",
] as const;

export type ShapePackId = (typeof SHAPE_PACKS)[number];

export const DEFAULT_SHAPE_PACK: ShapePackId = "glass-blue";

export interface ShapePlacement {
  /** Asset id within the pack (full/{id}.avif). */
  id: number;
  /** Corner anchors on the mockup box. */
  top?: number | string;
  left?: number | string;
  right?: number | string;
  bottom?: number | string;
  scale: number;
  tx: number; // % translateX
  ty: number; // % translateY
  rotate?: number;
  /** blur in em units (relative to mockup size). */
  blurEm: number;
  /** < 0 behind mockup, > 0 in front. */
  zIndex: number;
}

/** Seven layout presets — transforms from shots.so full preview. */
export const SHAPE_LAYOUTS: ShapePlacement[][] = [
  // 1
  [
    { id: 12, top: 0, left: 0, scale: 0.88, tx: -60, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, left: 0, scale: 1.1, tx: 100, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 9, top: 0, right: 0, scale: 0.77, tx: 100, ty: 15, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, right: 0, scale: 1.32, tx: 40, ty: 40, blurEm: 0.055, zIndex: -1 },
    { id: 4, bottom: 0, left: 0, scale: 1.21, tx: -50, ty: 50, blurEm: 0.055, zIndex: 1 },
    { id: 7, bottom: 0, left: 0, scale: 0.55, tx: -130, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  // 2
  [
    { id: 12, top: 0, left: 0, scale: 1.1, tx: -60, ty: -50, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, left: 0, scale: 0.55, tx: 80, ty: -120, blurEm: 0.165, zIndex: -1 },
    { id: 9, top: 0, right: 0, scale: 1.32, tx: 40, ty: -20, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, right: 0, scale: 0.77, tx: 80, ty: 80, blurEm: 0, zIndex: 2 },
    { id: 4, bottom: 0, left: 0, scale: 0.88, tx: -20, ty: 80, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, left: 0, scale: 0.66, tx: -100, ty: 10, blurEm: 0.165, zIndex: -1 },
  ],
  // 3
  [
    { id: 12, top: 0, right: 0, scale: 0.55, tx: 10, ty: -110, blurEm: 0, zIndex: 1 },
    { id: 7, top: 0, right: 0, scale: 0.385, tx: 190, ty: -70, blurEm: 0.11, zIndex: -1 },
    { id: 9, bottom: 0, right: 0, scale: 0.77, tx: 80, ty: -40, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.55, tx: 90, ty: 110, blurEm: 0, zIndex: 1 },
    { id: 4, bottom: 0, left: 0, scale: 1.155, tx: -45, ty: 45, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.385, tx: -160, ty: -80, blurEm: 0, zIndex: 1 },
  ],
  // 4
  [
    { id: 12, top: 0, left: 0, scale: 0.88, tx: -60, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, left: 0, scale: 1.1, tx: 100, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 9, top: 0, right: 0, scale: 0.77, tx: 100, ty: 15, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, right: 0, scale: 1.32, tx: 40, ty: 40, blurEm: 0.055, zIndex: -1 },
    { id: 4, bottom: 0, left: 0, scale: 1.21, tx: -50, ty: 50, blurEm: 0.055, zIndex: 1 },
    { id: 7, bottom: 0, left: 0, scale: 0.55, tx: -130, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  // 5
  [
    { id: 12, top: 0, left: 0, scale: 0.66, tx: 20, ty: -80, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, right: 0, scale: 1.43, tx: 20, ty: -40, blurEm: 0.055, zIndex: -1 },
    { id: 9, bottom: 0, right: 0, scale: 0.385, tx: 145, ty: 0, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, right: 0, scale: 0.77, tx: 0, ty: 85, blurEm: 0.055, zIndex: 1 },
    { id: 4, bottom: 0, left: 0, scale: 0.88, tx: -50, ty: 80, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.44, tx: -140, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  // 6
  [
    { id: 12, top: 0, left: 0, scale: 0.715, tx: -130, ty: -30, blurEm: 0, zIndex: -1 },
    { id: 7, top: 0, right: 0, scale: 0.825, tx: 80, ty: -40, blurEm: 0.11, zIndex: 1 },
    { id: 9, bottom: 0, right: 0, scale: 0.66, tx: 140, ty: 0, blurEm: 0, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.99, tx: -80, ty: 0, blurEm: 0.11, zIndex: 1 },
  ],
  // 7
  [
    { id: 12, top: 0, left: 0, scale: 0.66, tx: -140, ty: 10, blurEm: 0.33, zIndex: 1 },
    { id: 7, top: 0, right: 0, scale: 1.21, tx: 40, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 9, bottom: 0, right: 0, scale: 1.76, tx: 40, ty: 50, blurEm: 0.44, zIndex: 2 },
    { id: 7, bottom: 0, left: 0, scale: 0.88, tx: -60, ty: 50, blurEm: 0, zIndex: 1 },
  ],
];

/** Compact preview placements for the layout carousel (w200 assets). */
export const SHAPE_LAYOUT_PREVIEWS: ShapePlacement[][] = [
  [
    { id: 9, top: 0, left: 0, scale: 1.2, tx: -50, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 11, top: 0, right: 0, scale: 0.8, tx: 70, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 6, bottom: 0, right: 0, scale: 0.7, tx: 100, ty: 20, rotate: -15, blurEm: 0, zIndex: -2 },
    { id: 1, bottom: 0, left: 0, scale: 1.6, tx: -60, ty: 20, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 9, top: 0, left: 0, scale: 1, tx: -60, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 11, top: 0, left: 0, scale: 0.5, tx: 80, ty: -120, blurEm: 0, zIndex: -1 },
    { id: 6, top: 0, right: 0, scale: 1.2, tx: 40, ty: -20, blurEm: 0, zIndex: -1 },
    { id: 1, bottom: 0, right: 0, scale: 0.7, tx: 80, ty: 80, blurEm: 0, zIndex: 2 },
    { id: 4, bottom: 0, left: 0, scale: 0.8, tx: -20, ty: 80, blurEm: 0, zIndex: 1 },
    { id: 5, bottom: 0, left: 0, scale: 0.6, tx: -100, ty: 10, blurEm: 0, zIndex: -1 },
  ],
  [
    { id: 9, top: 0, right: 0, scale: 0.5, tx: 10, ty: -110, blurEm: 0, zIndex: 1 },
    { id: 11, top: 0, right: 0, scale: 0.35, tx: 190, ty: -70, blurEm: 0, zIndex: -1 },
    { id: 6, bottom: 0, right: 0, scale: 0.7, tx: 80, ty: -40, blurEm: 0, zIndex: -1 },
    { id: 1, bottom: 0, left: 0, scale: 0.5, tx: 90, ty: 110, blurEm: 0, zIndex: 1 },
    { id: 4, bottom: 0, left: 0, scale: 1.05, tx: -45, ty: 45, blurEm: 0, zIndex: -1 },
    { id: 5, bottom: 0, left: 0, scale: 0.35, tx: -160, ty: -80, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 9, top: 0, left: 0, scale: 0.8, tx: -60, ty: -60, blurEm: 0, zIndex: -1 },
    { id: 11, top: 0, left: 0, scale: 1, tx: 100, ty: -60, blurEm: 0, zIndex: -1 },
    { id: 6, top: 0, right: 0, scale: 0.7, tx: 100, ty: 15, blurEm: 0, zIndex: 1 },
    { id: 1, bottom: 0, right: 0, scale: 1.2, tx: 40, ty: 40, blurEm: 0, zIndex: -1 },
    { id: 4, bottom: 0, left: 0, scale: 1.1, tx: -50, ty: 50, blurEm: 0, zIndex: 1 },
    { id: 5, bottom: 0, left: 0, scale: 0.5, tx: -130, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 9, top: 0, left: 0, scale: 0.6, tx: 20, ty: -80, blurEm: 0, zIndex: -1 },
    { id: 11, top: 0, right: 0, scale: 1.3, tx: 20, ty: -40, blurEm: 0, zIndex: -1 },
    { id: 6, bottom: 0, right: 0, scale: 0.35, tx: 145, ty: 0, blurEm: 0, zIndex: 1 },
    { id: 1, bottom: 0, right: 0, scale: 0.7, tx: 0, ty: 85, blurEm: 0, zIndex: 1 },
    { id: 4, bottom: 0, left: 0, scale: 0.8, tx: -50, ty: 80, blurEm: 0, zIndex: -1 },
    { id: 5, bottom: 0, left: 0, scale: 0.4, tx: -140, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 9, top: 0, left: 0, scale: 0.65, tx: -130, ty: -30, blurEm: 0, zIndex: -1 },
    { id: 11, top: 0, right: 0, scale: 0.75, tx: 80, ty: -40, blurEm: 0, zIndex: 1 },
    { id: 6, bottom: 0, right: 0, scale: 0.6, tx: 140, ty: 0, blurEm: 0, zIndex: -1 },
    { id: 1, bottom: 0, left: 0, scale: 0.9, tx: -80, ty: 0, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 9, top: 0, left: 0, scale: 0.6, tx: -140, ty: 10, blurEm: 0, zIndex: 1 },
    { id: 11, top: 0, right: 0, scale: 1.1, tx: 40, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 6, bottom: 0, right: 0, scale: 1.6, tx: 40, ty: 50, blurEm: 0, zIndex: 2 },
    { id: 1, bottom: 0, left: 0, scale: 0.8, tx: -60, ty: 50, blurEm: 0, zIndex: 1 },
  ],
];

export function shapeAsset(
  pack: ShapePackId,
  id: number,
  size: "w200" | "full" = "full",
) {
  return `/scenes/shapes/${pack}/${size}/${id}.avif`;
}

export function shapePackThumb(pack: ShapePackId) {
  return shapeAsset(pack, 1, "w200");
}

export function isShapePack(id: string): id is ShapePackId {
  return (SHAPE_PACKS as readonly string[]).includes(id);
}
