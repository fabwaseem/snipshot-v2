/** Shadow overlay presets bundled from shots.so display-assets. */
export const SHADOW_SCENE_IDS = [
  "051",
  "011",
  "088",
  "020",
  "066",
  "086",
  "074",
  "032",
  "040",
  "049",
  "089",
  "082",
  "094",
  "061",
  "062",
  "087",
  "075",
  "030",
  "029",
  "028",
] as const;

export type ShadowSceneId = (typeof SHADOW_SCENE_IDS)[number];

export const DEFAULT_SHADOW_SCENE_ID: ShadowSceneId = "051";

/** How many shadow thumbs to show before the expand control. */
export const SHADOW_SCENE_COLLAPSED_COUNT = 5;

export function shadowSceneThumb(id: string) {
  return `/scenes/shadows/thumbs/${id}.jpg`;
}

export function shadowSceneFull(id: string) {
  return `/scenes/shadows/${id}.png`;
}

/** Defaults matching shots.so shadow scene layer. */
export const SHADOW_SCENE_DEFAULTS = {
  opacity: 55,
  blur: 40, // maps to ~0.4em at typical sizes; applied as % of em-scale
} as const;
