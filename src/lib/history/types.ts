import type { StyleTuning } from "@/lib/mockup-style";
import type { SceneShape } from "@/lib/shape-scenes";
import type {
  Annotation,
  CustomDimensions,
  LightPosition,
  MockupStyle,
  OutputRatio,
  SceneType,
  ShadowMode,
  WatermarkConfig,
} from "@/types";

/**
 * Undoable document state — everything that changes the canvas look.
 * Transient UI (active tool, selection, stroke prefs) is excluded.
 */
export interface EditorSnapshot {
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
  /** Active shadow overlay id when scene === "shadow". */
  sceneShadowId: string;
  /** 0–100 opacity for the shadow overlay. */
  sceneShadowOpacity: number;
  /** 3D shape pack when scene === "shapes". */
  shapePack: string;
  /** Editable shape instances around the mockup. */
  shapes: SceneShape[];
  annotations: Annotation[];
}

export interface HistoryPushOptions {
  /**
   * When set, rapid successive pushes with the same key (e.g. dragging a
   * slider) replace the last entry instead of flooding the stack.
   */
  coalesceKey?: string;
}
