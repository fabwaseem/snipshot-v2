import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  AppConfig,
  AppView,
  CaptureResult,
  DEFAULT_CONFIG,
  DisplayInfo,
} from "@/types";

interface AppState {
  view: AppView;
  screenshot: CaptureResult | null;
  regionSource: CaptureResult | null;
  regionDisplay: DisplayInfo | null;
  config: AppConfig;
  setView: (view: AppView) => void;
  setScreenshot: (shot: CaptureResult | null) => void;
  setRegionSource: (shot: CaptureResult | null, display: DisplayInfo | null) => void;
  setConfig: (patch: Partial<AppConfig>) => void;
  updateHotkeys: (hotkeys: AppConfig["hotkeys"]) => void;
  updateExport: (exportCfg: Partial<AppConfig["export"]>) => void;
  updateQuickSave: (qs: Partial<AppConfig["quickSave"]>) => void;
  updateStartup: (s: Partial<AppConfig["startup"]>) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      view: "home",
      screenshot: null,
      regionSource: null,
      regionDisplay: null,
      config: DEFAULT_CONFIG,
      setView: (view) => set({ view }),
      setScreenshot: (screenshot) =>
        set({
          screenshot,
          view: screenshot ? "editor" : "home",
        }),
      setRegionSource: (regionSource, regionDisplay) =>
        set({ regionSource, regionDisplay, view: "overlay" }),
      setConfig: (patch) =>
        set((s) => ({ config: { ...s.config, ...patch } })),
      updateHotkeys: (hotkeys) =>
        set((s) => ({ config: { ...s.config, hotkeys } })),
      updateExport: (exportCfg) =>
        set((s) => ({
          config: { ...s.config, export: { ...s.config.export, ...exportCfg } },
        })),
      updateQuickSave: (qs) =>
        set((s) => ({
          config: {
            ...s.config,
            quickSave: { ...s.config.quickSave, ...qs },
          },
        })),
      updateStartup: (startup) =>
        set((s) => ({
          config: { ...s.config, startup: { ...s.config.startup, ...startup } },
        })),
    }),
    {
      name: "snipshot-config",
      partialize: (s) => ({ config: s.config }),
    },
  ),
);
