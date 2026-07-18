export interface CaptureResult {
  width: number;
  height: number;
  data: string;
}

export interface DisplayInfo {
  index: number;
  id: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  scaleFactor: number;
  isPrimary: boolean;
}

export interface DisplayCapture {
  info: DisplayInfo;
  screenshot: CaptureResult;
}

export interface OverlayWindowInfo {
  id: number;
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface WindowOverlaySession {
  info: DisplayInfo;
  windows: OverlayWindowInfo[];
}

export interface WindowInfo {
  id: number;
  title: string;
  appName: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isMinimized: boolean;
}

export type CaptureMode = "fullscreen" | "region" | "window";
export type AppView = "home" | "editor" | "overlay" | "windows" | "displays";

export type AnnotationType =
  | "rectangle"
  | "ellipse"
  | "arrow"
  | "line"
  | "text"
  | "spotlight";

export type EditorTool = "select" | AnnotationType;

export interface Annotation {
  id: string;
  type: AnnotationType;
  x: number;
  y: number;
  width: number;
  height: number;
  stroke: string;
  strokeWidth: number;
  fill?: string;
  fillColor?: string;
  borderRadius?: number;
  opacity?: number;
  points?: number[];
  text?: string;
  fontSize?: number;
  fontStyle?: "normal" | "bold" | "italic" | "bold italic";
  dimOpacity?: number;
}

export type OutputRatio =
  | "auto"
  | "1:1"
  | "4:3"
  | "5:4"
  | "3:2"
  | "16:9"
  | "9:16"
  | "4:5"
  | "3:4"
  | "2:3";

export interface CustomDimensions {
  width: number;
  height: number;
}

export type MockupStyle =
  | "default"
  | "glass"
  | "inset"
  | "border"
  | "retro"
  | "stack";

export type ShadowMode = "none" | "shadow";

export type SceneType = "none" | "shadow" | "shapes";

export type WatermarkLayout = "none" | "inline" | "stack" | "mark";
export type WatermarkStyleKind = "default" | "shadow" | "glass" | "badge";
export type WatermarkTheme = "light" | "dark";
export type WatermarkPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "middle-left"
  | "middle-center"
  | "middle-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export interface WatermarkConfig {
  layout: WatermarkLayout;
  text: string;
  /** Data URL or remote URL for the watermark mark. */
  image: string | null;
  style: WatermarkStyleKind;
  theme: WatermarkTheme;
  position: WatermarkPosition;
  /** 20–120 visual scale. */
  size: number;
  /** 0–40 edge inset. */
  inset: number;
}

export interface LightPosition {
  /** Normalized -1..1, where the light comes FROM. Shadow falls opposite. */
  x: number;
  y: number;
}

export interface HotkeyConfig {
  fullscreen: string;
  region: string;
  window: string;
}

export interface StartupConfig {
  launchOnStartup: boolean;
  minimizeToTray: boolean;
  closeToTray: boolean;
}

export interface QuickSaveConfig {
  folder: string;
  pattern: "timestamp" | "date" | "increment";
}

export type ExportFormat = "png" | "jpeg" | "webp";

export interface ExportConfig {
  defaultFormat: ExportFormat;
  jpegQuality: number;
  autoCopyToClipboard: boolean;
}

export interface AppConfig {
  hotkeys: HotkeyConfig;
  startup: StartupConfig;
  quickSave: QuickSaveConfig;
  export: ExportConfig;
}

export const DEFAULT_CONFIG: AppConfig = {
  hotkeys: {
    fullscreen: "PrintScreen",
    region: "CommandOrControl+PrintScreen",
    window: "CommandOrControl+Shift+PrintScreen",
  },
  startup: {
    launchOnStartup: false,
    minimizeToTray: false,
    closeToTray: true,
  },
  quickSave: {
    folder: "",
    pattern: "timestamp",
  },
  export: {
    defaultFormat: "png",
    jpegQuality: 95,
    autoCopyToClipboard: true,
  },
};
