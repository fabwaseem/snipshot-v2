import { cloneStyleDefaults, type StyleTuning } from "@/lib/mockup-style";
import { cloneShapes } from "@/lib/shape-scenes";
import type { Annotation, MockupStyle } from "@/types";
import type { EditorSnapshot } from "./types";

function cloneAnnotations(annotations: Annotation[]): Annotation[] {
  return annotations.map((a) => ({
    ...a,
    points: a.points ? [...a.points] : undefined,
  }));
}

function cloneStyleTuning(
  tuning: Record<MockupStyle, StyleTuning>,
): Record<MockupStyle, StyleTuning> {
  const out = {} as Record<MockupStyle, StyleTuning>;
  for (const key of Object.keys(tuning) as MockupStyle[]) {
    out[key] = { ...tuning[key] };
  }
  return out;
}

/** Deep-ish clone of an undoable document snapshot. */
export function cloneSnapshot(snap: EditorSnapshot): EditorSnapshot {
  return {
    ...snap,
    customDimensions: snap.customDimensions
      ? { ...snap.customDimensions }
      : null,
    lightPos: { ...snap.lightPos },
    watermark: { ...snap.watermark },
    styleTuning: cloneStyleTuning(snap.styleTuning),
    shapes: cloneShapes(snap.shapes),
    annotations: cloneAnnotations(snap.annotations),
  };
}

type SnapshotSource = {
  [K in keyof EditorSnapshot]: EditorSnapshot[K];
};

/** Capture the current document state from the editor store. */
export function captureSnapshot(state: SnapshotSource): EditorSnapshot {
  return cloneSnapshot({
    padding: state.padding,
    cornerRadius: state.cornerRadius,
    frameRoundness: state.frameRoundness,
    shadowSize: state.shadowSize,
    backgroundColor: state.backgroundColor,
    outputRatio: state.outputRatio,
    customDimensions: state.customDimensions,
    mockupStyle: state.mockupStyle,
    styleTuning: state.styleTuning,
    shadowMode: state.shadowMode,
    shadowOpacity: state.shadowOpacity,
    shadowBlur: state.shadowBlur,
    shadowSpread: state.shadowSpread,
    lightPos: state.lightPos,
    hideMockup: state.hideMockup,
    noiseOpacity: state.noiseOpacity,
    bgBlur: state.bgBlur,
    watermark: state.watermark,
    scene: state.scene,
    sceneShadowId: state.sceneShadowId,
    sceneShadowOpacity: state.sceneShadowOpacity,
    shapePack: state.shapePack,
    shapes: state.shapes,
    annotations: state.annotations,
  });
}

/** Fields to write back into the store when restoring a snapshot. */
export function snapshotToState(snap: EditorSnapshot): EditorSnapshot & {
  selectedId: null;
  selectedShapeId: null;
} {
  return {
    ...cloneSnapshot(snap),
    selectedId: null,
    selectedShapeId: null,
  };
}

export function emptySnapshotBase(): Pick<
  EditorSnapshot,
  "styleTuning" | "annotations"
> {
  return {
    styleTuning: cloneStyleDefaults(),
    annotations: [],
  };
}
