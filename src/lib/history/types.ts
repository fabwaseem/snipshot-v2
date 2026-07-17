import type { StyleTuning } from "@/lib/mockup-style";
import type {
  Annotation,
  CustomDimensions,
  LightPosition,
  MockupStyle,
  OutputRatio,
  SceneType,
  ShadowMode,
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
  lightPos: LightPosition;
  hideMockup: boolean;
  noiseOpacity: number;
  watermarkEnabled: boolean;
  watermarkText: string;
  scene: SceneType;
  annotations: Annotation[];
}

export interface HistoryPushOptions {
  /**
   * When set, rapid successive pushes with the same key (e.g. dragging a
   * slider) replace the last entry instead of flooding the stack.
   */
  coalesceKey?: string;
}
