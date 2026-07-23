import { create } from "zustand";
import {
  captureSnapshot,
  HistoryStack,
  snapshotToState,
  type EditorSnapshot,
  type HistoryPushOptions,
} from "@/lib/history";
import {
  cloneStyleDefaults,
  STYLE_DEFAULTS,
  type StyleTuning,
} from "@/lib/mockup-style";
import { DEFAULT_WATERMARK } from "@/lib/watermark";
import {
  DEFAULT_SHADOW_SCENE_ID,
  SHADOW_SCENE_DEFAULTS,
} from "@/lib/shadow-scenes";
import { DEFAULT_SHAPE_PACK, DEFAULT_SHAPES, type SceneShape } from "@/lib/shape-scenes";
import { defaultPaddingForImage, maxPaddingForImage } from "@/lib/padding";
import type {
  Annotation,
  CustomDimensions,
  EditorTool,
  LightPosition,
  MockupStyle,
  OutputRatio,
  SceneType,
  ShadowMode,
  WatermarkConfig,
} from "@/types";

interface EditorState {
  padding: number;
  cornerRadius: number;
  frameRoundness: number;
  shadowSize: number;
  backgroundColor: string;
  outputRatio: OutputRatio;
  customDimensions: CustomDimensions | null;
  mockupStyle: MockupStyle;
  styleTuning: Record<MockupStyle, StyleTuning>;
  shadowMode: ShadowMode;
  shadowOpacity: number;
  shadowBlur: number;
  shadowSpread: number;
  lightPos: LightPosition;
  hideMockup: boolean;
  noiseOpacity: number;
  bgBlur: number;
  watermark: WatermarkConfig;
  scene: SceneType;
  sceneShadowId: string;
  sceneShadowOpacity: number;
  shapePack: string;
  shapes: SceneShape[];
  /** UI-only — not in undo history. */
  selectedShapeId: string | null;
  activeTool: EditorTool;
  annotations: Annotation[];
  selectedId: string | null;
  strokeColor: string;
  strokeWidth: number;
  fontSize: number;
  fontStyle: "normal" | "bold" | "italic" | "bold italic";
  /** Reactive flags for the top bar. */
  canUndo: boolean;
  canRedo: boolean;
  setPadding: (n: number) => void;
  setCornerRadius: (n: number) => void;
  setFrameRoundness: (n: number) => void;
  setShadowSize: (n: number) => void;
  setMockupStyle: (s: MockupStyle) => void;
  updateStyleTuning: (patch: Partial<StyleTuning>) => void;
  resetStyleTuning: () => void;
  setShadowMode: (m: ShadowMode) => void;
  setShadowOpacity: (n: number) => void;
  setShadowBlur: (n: number) => void;
  setShadowSpread: (n: number) => void;
  setLightPos: (p: LightPosition) => void;
  setHideMockup: (b: boolean) => void;
  setNoiseOpacity: (n: number) => void;
  setBgBlur: (n: number) => void;
  updateWatermark: (patch: Partial<WatermarkConfig>) => void;
  setScene: (s: SceneType) => void;
  setSceneShadowId: (id: string) => void;
  setSceneShadowOpacity: (n: number) => void;
  setShapePack: (pack: string) => void;
  setShapes: (shapes: SceneShape[]) => void;
  updateShape: (
    id: string,
    patch: Partial<SceneShape>,
    opts?: HistoryPushOptions,
  ) => void;
  setSelectedShapeId: (id: string | null) => void;
  setBackgroundColor: (c: string) => void;
  setOutputRatio: (r: OutputRatio) => void;
  setCustomDimensions: (d: CustomDimensions | null) => void;
  setActiveTool: (t: EditorTool) => void;
  setStrokeColor: (c: string) => void;
  setStrokeWidth: (n: number) => void;
  setFontSize: (n: number) => void;
  setFontStyle: (s: "normal" | "bold" | "italic" | "bold italic") => void;
  setSelectedId: (id: string | null) => void;
  addAnnotation: (a: Annotation) => void;
  updateAnnotation: (id: string, patch: Partial<Annotation>) => void;
  removeSelected: () => void;
  clearAnnotations: () => void;
  /** Apply many document fields as a single undoable step (Surprise Me). */
  applyDocument: (patch: Partial<EditorSnapshot>) => void;
  undo: () => void;
  redo: () => void;
  /**
   * New capture/import: keep look settings, only scale padding to the
   * image and clear annotations (coordinates belong to the old shot).
   */
  adaptToImage: (size: { width: number; height: number }) => void;
  /** Full factory reset (Start over / leave editor). */
  resetEditor: () => void;
}

const TOOL_DEFAULTS = {
  activeTool: "select" as EditorTool,
  strokeColor: "#e8a04a",
  strokeWidth: 4,
  fontSize: 32,
  fontStyle: "normal" as const,
};

const FRAME_DEFAULTS = {
  padding: 48,
  cornerRadius: 14,
  frameRoundness: 0,
  shadowSize: 28,
  backgroundColor:
    "linear-gradient(140deg, #ff6432 12.8%, #ff0065 43.52%, #7b2eff 84.34%)",
  outputRatio: "auto" as OutputRatio,
  customDimensions: null as CustomDimensions | null,
  mockupStyle: "default" as MockupStyle,
  styleTuning: cloneStyleDefaults(),
  shadowMode: "shadow" as ShadowMode,
  shadowOpacity: 55,
  shadowBlur: 40,
  shadowSpread: 0,
  lightPos: { x: 0.35, y: -0.45 } as LightPosition,
  hideMockup: false,
  noiseOpacity: 0,
  bgBlur: 0,
  watermark: { ...DEFAULT_WATERMARK },
  scene: "none" as SceneType,
  sceneShadowId: DEFAULT_SHADOW_SCENE_ID,
  sceneShadowOpacity: SHADOW_SCENE_DEFAULTS.opacity,
  shapePack: DEFAULT_SHAPE_PACK,
  shapes: DEFAULT_SHAPES,
};

const stack = new HistoryStack(80);

function syncFlags() {
  return {
    canUndo: stack.canUndo,
    canRedo: stack.canRedo,
  };
}

export const useEditorStore = create<EditorState>()((set, get) => {
  /** Record current doc, then apply a partial update. */
  function commit(
    patch: Partial<EditorState>,
    opts: HistoryPushOptions = {},
  ) {
    const state = get();
    stack.push(captureSnapshot(state), opts);
    set({ ...patch, ...syncFlags() });
  }

  return {
    ...FRAME_DEFAULTS,
    ...TOOL_DEFAULTS,
    annotations: [],
    selectedId: null,
    selectedShapeId: null,
    canUndo: false,
    canRedo: false,

    setPadding: (padding) => {
      if (get().padding === padding) return;
      commit({ padding }, { coalesceKey: "padding" });
    },
    setCornerRadius: (cornerRadius) => {
      if (get().cornerRadius === cornerRadius) return;
      commit({ cornerRadius }, { coalesceKey: "cornerRadius" });
    },
    setFrameRoundness: (frameRoundness) => {
      if (get().frameRoundness === frameRoundness) return;
      commit({ frameRoundness }, { coalesceKey: "frameRoundness" });
    },
    setShadowSize: (shadowSize) => {
      if (get().shadowSize === shadowSize) return;
      commit({ shadowSize }, { coalesceKey: "shadowSize" });
    },
    setMockupStyle: (mockupStyle) => {
      if (get().mockupStyle === mockupStyle) return;
      commit({ mockupStyle });
    },
    updateStyleTuning: (patch) => {
      const { mockupStyle, styleTuning } = get();
      const cur = styleTuning[mockupStyle];
      const next = { ...cur, ...patch };
      const unchanged = (Object.keys(patch) as (keyof StyleTuning)[]).every(
        (k) => cur[k] === next[k],
      );
      if (unchanged) return;
      const keys = Object.keys(patch).join(",");
      commit(
        {
          styleTuning: {
            ...styleTuning,
            [mockupStyle]: next,
          },
        },
        { coalesceKey: `tuning:${mockupStyle}:${keys}` },
      );
    },
    resetStyleTuning: () => {
      const { mockupStyle, styleTuning } = get();
      commit({
        styleTuning: {
          ...styleTuning,
          [mockupStyle]: { ...STYLE_DEFAULTS[mockupStyle] },
        },
      });
    },
    setShadowMode: (shadowMode) => {
      if (get().shadowMode === shadowMode) return;
      commit({ shadowMode });
    },
    setShadowOpacity: (shadowOpacity) => {
      if (get().shadowOpacity === shadowOpacity) return;
      commit({ shadowOpacity }, { coalesceKey: "shadowOpacity" });
    },
    setShadowBlur: (shadowBlur) => {
      if (get().shadowBlur === shadowBlur) return;
      commit({ shadowBlur }, { coalesceKey: "shadowBlur" });
    },
    setShadowSpread: (shadowSpread) => {
      if (get().shadowSpread === shadowSpread) return;
      commit({ shadowSpread }, { coalesceKey: "shadowSpread" });
    },
    setLightPos: (lightPos) => {
      const cur = get().lightPos;
      if (cur.x === lightPos.x && cur.y === lightPos.y) return;
      commit({ lightPos }, { coalesceKey: "lightPos" });
    },
    setHideMockup: (hideMockup) => {
      if (get().hideMockup === hideMockup) return;
      commit({ hideMockup });
    },
    setNoiseOpacity: (noiseOpacity) => {
      if (get().noiseOpacity === noiseOpacity) return;
      commit({ noiseOpacity }, { coalesceKey: "noiseOpacity" });
    },
    setBgBlur: (bgBlur) => {
      if (get().bgBlur === bgBlur) return;
      commit({ bgBlur }, { coalesceKey: "bgBlur" });
    },
    updateWatermark: (patch) => {
      const cur = get().watermark;
      const next = { ...cur, ...patch };
      const unchanged = (Object.keys(patch) as (keyof WatermarkConfig)[]).every(
        (k) => cur[k] === next[k],
      );
      if (unchanged) return;
      const keys = Object.keys(patch).join(",");
      commit({ watermark: next }, { coalesceKey: `watermark:${keys}` });
    },
    setScene: (scene) => {
      if (get().scene === scene) return;
      commit({ scene });
    },
    setSceneShadowId: (sceneShadowId) => {
      if (get().sceneShadowId === sceneShadowId) return;
      commit({ sceneShadowId });
    },
    setSceneShadowOpacity: (sceneShadowOpacity) => {
      if (get().sceneShadowOpacity === sceneShadowOpacity) return;
      commit(
        { sceneShadowOpacity },
        { coalesceKey: "sceneShadowOpacity" },
      );
    },
    setShapePack: (shapePack) => {
      if (get().shapePack === shapePack) return;
      commit({ shapePack });
    },
    setShapes: (shapes) => {
      commit({ shapes, selectedShapeId: null });
    },
    updateShape: (id, patch, opts = {}) => {
      const shapes = get().shapes;
      const idx = shapes.findIndex((s) => s.id === id);
      if (idx < 0) return;
      const cur = shapes[idx]!;
      // Locked shapes only accept lock/unlock toggles.
      if (cur.locked) {
        const keys = Object.keys(patch) as (keyof SceneShape)[];
        if (keys.length !== 1 || keys[0] !== "locked") return;
      }
      const next = { ...cur, ...patch };
      const unchanged = (Object.keys(patch) as (keyof SceneShape)[]).every(
        (k) => cur[k] === next[k],
      );
      if (unchanged) return;
      const updated = shapes.map((s) => (s.id === id ? next : s));
      commit({ shapes: updated }, opts);
    },
    setSelectedShapeId: (selectedShapeId) => {
      if (get().selectedShapeId === selectedShapeId) return;
      set({ selectedShapeId });
    },
    setBackgroundColor: (backgroundColor) => {
      if (get().backgroundColor === backgroundColor) return;
      commit({ backgroundColor });
    },
    setOutputRatio: (outputRatio) => {
      if (
        get().outputRatio === outputRatio &&
        get().customDimensions === null
      ) {
        return;
      }
      commit({ outputRatio, customDimensions: null });
    },
    setCustomDimensions: (customDimensions) => {
      commit({ customDimensions });
    },

    // Tool prefs — not undoable document state.
    setActiveTool: (activeTool) => set({ activeTool }),
    setStrokeColor: (strokeColor) => set({ strokeColor }),
    setStrokeWidth: (strokeWidth) => set({ strokeWidth }),
    setFontSize: (fontSize) => set({ fontSize }),
    setFontStyle: (fontStyle) => set({ fontStyle }),
    setSelectedId: (selectedId) => set({ selectedId }),

    addAnnotation: (a) => {
      const { annotations } = get();
      commit(
        {
          annotations: [...annotations, a],
          selectedId: a.id,
          activeTool: "select",
        },
      );
    },
    updateAnnotation: (id, patch) => {
      const { annotations } = get();
      const target = annotations.find((a) => a.id === id);
      if (!target) return;
      commit(
        {
          annotations: annotations.map((a) =>
            a.id === id ? { ...a, ...patch } : a,
          ),
        },
        { coalesceKey: `ann:${id}` },
      );
    },
    removeSelected: () => {
      const { selectedId, annotations } = get();
      if (!selectedId) return;
      commit({
        annotations: annotations.filter((a) => a.id !== selectedId),
        selectedId: null,
      });
    },
    clearAnnotations: () => {
      if (!get().annotations.length) return;
      commit({ annotations: [], selectedId: null });
    },

    applyDocument: (patch) => {
      stack.breakCoalesce();
      commit(patch as Partial<EditorState>);
    },

    undo: () => {
      const state = get();
      const prev = stack.undo(captureSnapshot(state));
      if (!prev) return;
      set({ ...snapshotToState(prev), ...syncFlags() });
    },
    redo: () => {
      const state = get();
      const next = stack.redo(captureSnapshot(state));
      if (!next) return;
      set({ ...snapshotToState(next), ...syncFlags() });
    },

    adaptToImage: (size) => {
      if (!(size.width > 0 && size.height > 0)) return;
      const padding = defaultPaddingForImage(size.width, size.height);
      const maxPad = maxPaddingForImage(size.width, size.height);
      stack.clear();
      set({
        padding: Math.min(padding, maxPad),
        annotations: [],
        selectedId: null,
        selectedShapeId: null,
        ...syncFlags(),
      });
    },

    resetEditor: () => {
      stack.clear();
      set({
        ...FRAME_DEFAULTS,
        styleTuning: cloneStyleDefaults(),
        shapes: DEFAULT_SHAPES.map((s) => ({ ...s })),
        ...TOOL_DEFAULTS,
        annotations: [],
        selectedId: null,
        selectedShapeId: null,
        ...syncFlags(),
      });
    },
  };
});
