/**
 * 3D shape scene packs + editable placements.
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

/** Intrinsic shape size as a fraction of the mockup's shorter side. */
export const SHAPE_BASE_RATIO = 0.38;

export interface ShapePlacement {
  /** Asset id within the pack (full/{id}.avif). */
  id: number;
  top?: number | string;
  left?: number | string;
  right?: number | string;
  bottom?: number | string;
  scale: number;
  tx: number;
  ty: number;
  rotate?: number;
  blurEm: number;
  zIndex: number;
}

/** Editable instance placed around the mockup. */
export interface SceneShape {
  id: string;
  assetId: number;
  /** Center X as % of mockup width (0 = left, 100 = right). */
  x: number;
  /** Center Y as % of mockup height. */
  y: number;
  /** Multiplier on SHAPE_BASE_RATIO size. */
  scale: number;
  rotate: number;
  /** 0–100 */
  opacity: number;
  blurEm: number;
  /** < 0 behind mockup, > 0 in front */
  zIndex: number;
  /** When true, position/style cannot change and randomize won't remove it. */
  locked?: boolean;
}

/** Seven layout presets — transforms from shots.so full preview. */
export const SHAPE_LAYOUTS: ShapePlacement[][] = [
  [
    { id: 12, top: 0, left: 0, scale: 0.88, tx: -60, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, left: 0, scale: 1.1, tx: 100, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 9, top: 0, right: 0, scale: 0.77, tx: 100, ty: 15, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, right: 0, scale: 1.32, tx: 40, ty: 40, blurEm: 0.055, zIndex: -1 },
    { id: 4, bottom: 0, left: 0, scale: 1.21, tx: -50, ty: 50, blurEm: 0.055, zIndex: 1 },
    { id: 7, bottom: 0, left: 0, scale: 0.55, tx: -130, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 12, top: 0, left: 0, scale: 1.1, tx: -60, ty: -50, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, left: 0, scale: 0.55, tx: 80, ty: -120, blurEm: 0.165, zIndex: -1 },
    { id: 9, top: 0, right: 0, scale: 1.32, tx: 40, ty: -20, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, right: 0, scale: 0.77, tx: 80, ty: 80, blurEm: 0, zIndex: 2 },
    { id: 4, bottom: 0, left: 0, scale: 0.88, tx: -20, ty: 80, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, left: 0, scale: 0.66, tx: -100, ty: 10, blurEm: 0.165, zIndex: -1 },
  ],
  [
    { id: 12, top: 0, right: 0, scale: 0.55, tx: 10, ty: -110, blurEm: 0, zIndex: 1 },
    { id: 7, top: 0, right: 0, scale: 0.385, tx: 190, ty: -70, blurEm: 0.11, zIndex: -1 },
    { id: 9, bottom: 0, right: 0, scale: 0.77, tx: 80, ty: -40, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.55, tx: 90, ty: 110, blurEm: 0, zIndex: 1 },
    { id: 4, bottom: 0, left: 0, scale: 1.155, tx: -45, ty: 45, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.385, tx: -160, ty: -80, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 12, top: 0, left: 0, scale: 0.88, tx: -60, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, left: 0, scale: 1.1, tx: 100, ty: -60, blurEm: 0.055, zIndex: -1 },
    { id: 9, top: 0, right: 0, scale: 0.77, tx: 100, ty: 15, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, right: 0, scale: 1.32, tx: 40, ty: 40, blurEm: 0.055, zIndex: -1 },
    { id: 4, bottom: 0, left: 0, scale: 1.21, tx: -50, ty: 50, blurEm: 0.055, zIndex: 1 },
    { id: 7, bottom: 0, left: 0, scale: 0.55, tx: -130, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 12, top: 0, left: 0, scale: 0.66, tx: 20, ty: -80, blurEm: 0.055, zIndex: -1 },
    { id: 7, top: 0, right: 0, scale: 1.43, tx: 20, ty: -40, blurEm: 0.055, zIndex: -1 },
    { id: 9, bottom: 0, right: 0, scale: 0.385, tx: 145, ty: 0, blurEm: 0, zIndex: 1 },
    { id: 7, bottom: 0, right: 0, scale: 0.77, tx: 0, ty: 85, blurEm: 0.055, zIndex: 1 },
    { id: 4, bottom: 0, left: 0, scale: 0.88, tx: -50, ty: 80, blurEm: 0.055, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.44, tx: -140, ty: -50, blurEm: 0, zIndex: 1 },
  ],
  [
    { id: 12, top: 0, left: 0, scale: 0.715, tx: -130, ty: -30, blurEm: 0, zIndex: -1 },
    { id: 7, top: 0, right: 0, scale: 0.825, tx: 80, ty: -40, blurEm: 0.11, zIndex: 1 },
    { id: 9, bottom: 0, right: 0, scale: 0.66, tx: 140, ty: 0, blurEm: 0, zIndex: -1 },
    { id: 7, bottom: 0, left: 0, scale: 0.99, tx: -80, ty: 0, blurEm: 0.11, zIndex: 1 },
  ],
  [
    { id: 12, top: 0, left: 0, scale: 0.66, tx: -140, ty: 10, blurEm: 0.33, zIndex: 1 },
    { id: 7, top: 0, right: 0, scale: 1.21, tx: 40, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 9, bottom: 0, right: 0, scale: 1.76, tx: 40, ty: 50, blurEm: 0.44, zIndex: 2 },
    { id: 7, bottom: 0, left: 0, scale: 0.88, tx: -60, ty: 50, blurEm: 0, zIndex: 1 },
  ],
];

/** Compact preview placements for the scene tile thumb. */
export const SHAPE_LAYOUT_PREVIEWS: ShapePlacement[][] = [
  [
    { id: 9, top: 0, left: 0, scale: 1.2, tx: -50, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 11, top: 0, right: 0, scale: 0.8, tx: 70, ty: -50, blurEm: 0, zIndex: -1 },
    { id: 6, bottom: 0, right: 0, scale: 0.7, tx: 100, ty: 20, rotate: -15, blurEm: 0, zIndex: -2 },
    { id: 1, bottom: 0, left: 0, scale: 1.6, tx: -60, ty: 20, blurEm: 0, zIndex: 1 },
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

/** Convert a preset placement into an editable center-% shape. */
export function placementToSceneShape(
  p: ShapePlacement,
  index: number,
  seed = "s",
): SceneShape {
  // Old renderer anchored the image box to a corner (left/right/top/bottom = 0),
  // then applied scale + translate%. Center starts at half the shape size in from
  // that corner; translate% is relative to the shape element (~SHAPE_BASE_RATIO).
  const halfPct = (SHAPE_BASE_RATIO * 100) / 2;
  const movePct = SHAPE_BASE_RATIO * 100;

  let cx = 50;
  let cy = 50;
  if (p.left !== undefined) cx = halfPct;
  else if (p.right !== undefined) cx = 100 - halfPct;
  if (p.top !== undefined) cy = halfPct;
  else if (p.bottom !== undefined) cy = 100 - halfPct;

  return {
    id: `${seed}-${index}-${p.id}`,
    assetId: p.id,
    x: cx + (p.tx / 100) * movePct,
    y: cy + (p.ty / 100) * movePct,
    scale: p.scale,
    rotate: p.rotate ?? 0,
    opacity: 100,
    blurEm: p.blurEm,
    zIndex: p.zIndex,
    locked: false,
  };
}

export function shapesFromLayout(layoutIndex: number, seed?: string): SceneShape[] {
  const i =
    ((layoutIndex % SHAPE_LAYOUTS.length) + SHAPE_LAYOUTS.length) %
    SHAPE_LAYOUTS.length;
  const layout = SHAPE_LAYOUTS[i] ?? SHAPE_LAYOUTS[0]!;
  const s = seed ?? `L${i}`;
  return layout.map((p, idx) => placementToSceneShape(p, idx, s));
}

/** Replace unlocked shapes with a new layout; keep locked shapes as-is. */
export function shapesFromLayoutPreservingLocked(
  current: SceneShape[],
  layoutIndex: number,
  seed?: string,
): SceneShape[] {
  const locked = current.filter((s) => s.locked);
  const next = shapesFromLayout(layoutIndex, seed);
  return [...locked, ...next];
}

export function cloneShapes(shapes: SceneShape[]): SceneShape[] {
  return shapes.map((s) => ({ ...s }));
}

export const DEFAULT_SHAPES: SceneShape[] = shapesFromLayout(0, "default");
