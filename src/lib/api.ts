import { invoke } from "@tauri-apps/api/core";
import type {
  CaptureResult,
  DisplayCapture,
  DisplayInfo,
  HotkeyConfig,
  WindowInfo,
  WindowOverlaySession,
} from "@/types";

export const api = {
  listDisplays: () => invoke<DisplayInfo[]>("list_displays"),
  captureFullscreen: (displayIndex?: number) =>
    invoke<CaptureResult>("capture_fullscreen", { displayIndex }),
  finishRegionCapture: (
    displayIndex: number,
    x: number,
    y: number,
    width: number,
    height: number,
  ) =>
    invoke<CaptureResult>("finish_region_capture", {
      displayIndex,
      x,
      y,
      width,
      height,
    }),
  getOverlayDisplay: (displayIndex: number) =>
    invoke<DisplayCapture | null>("get_overlay_display", { displayIndex }),
  cancelOverlay: () => invoke<void>("cancel_overlay"),
  startRegionOverlays: () => invoke("start_region_overlays"),
  startWindowOverlays: () => invoke("start_window_overlays"),
  getWindowOverlaySession: (displayIndex: number) =>
    invoke<WindowOverlaySession | null>("get_window_overlay_session", {
      displayIndex,
    }),
  finishWindowCapture: (windowId: number) =>
    invoke<CaptureResult>("finish_window_capture", { windowId }),
  captureDisplayThumbnail: (
    index: number,
    maxWidth?: number,
    maxHeight?: number,
  ) =>
    invoke<CaptureResult>("capture_display_thumbnail", {
      index,
      maxWidth,
      maxHeight,
    }),
  startDisplayPicker: () => invoke("start_display_picker"),
  confirmDisplayCapture: (displayIndex: number) =>
    invoke<CaptureResult>("confirm_display_capture", { displayIndex }),
  listWindows: () => invoke<WindowInfo[]>("list_capture_windows"),
  captureWindow: (id: number) => invoke<CaptureResult>("capture_window", { id }),
  saveImage: (
    dataB64: string,
    path: string,
    format?: string,
    jpegQuality?: number,
  ) => invoke<void>("save_image", { dataB64, path, format, jpegQuality }),
  quickSaveImage: (opts: {
    dataB64: string;
    folder?: string;
    pattern?: string;
    format?: string;
    jpegQuality?: number;
  }) => invoke<string>("quick_save_image", opts),
  copyImageClipboard: (dataB64: string) =>
    invoke<void>("copy_image_clipboard", { dataB64 }),
  defaultSaveFolder: () => invoke<string>("default_save_folder"),
  hideMain: () => invoke<void>("hide_main_window"),
  showMain: () => invoke<void>("show_main_window"),
  registerHotkeys: (bindings: HotkeyConfig) =>
    invoke<void>("register_hotkeys", { bindings }),
};
