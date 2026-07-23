import { useCallback, useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { listen } from "@tauri-apps/api/event";
import { Toaster } from "react-hot-toast";
import { TitleBar } from "@/components/TitleBar";
import { CaptureHome } from "@/components/CaptureHome";
import { EditorView } from "@/components/EditorView";
import { WindowPicker } from "@/components/WindowPicker";
import { CaptureOverlay } from "@/components/CaptureOverlay";
import { SettingsModal } from "@/components/SettingsModal";
import { UpdateChecker } from "@/components/UpdateChecker";
import { api } from "@/lib/api";
import { importImageFromDialog } from "@/lib/import-image";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import { useEditorStore } from "@/stores/editor";
import type { CaptureResult } from "@/types";

type OverlayBoot = {
  mode: "region" | "pick" | "window";
  displayIndex: number;
} | null;

function parseOverlayBoot(): OverlayBoot {
  const label = getCurrentWindow().label;
  if (!label.startsWith("overlay-")) return null;
  const fromLabel = Number.parseInt(label.slice("overlay-".length), 10);
  try {
    const q = new URLSearchParams(window.location.search);
    const mode = q.get("mode");
    const display = Number.parseInt(q.get("display") ?? "", 10);
    if (mode === "region" || mode === "pick" || mode === "window") {
      return {
        mode,
        displayIndex: Number.isNaN(display)
          ? Number.isNaN(fromLabel)
            ? 0
            : fromLabel
          : display,
      };
    }
  } catch {
    /* ignore */
  }
  return { mode: "pick", displayIndex: Number.isNaN(fromLabel) ? 0 : fromLabel };
}

export default function App() {
  const view = useAppStore((s) => s.view);
  const setScreenshot = useAppStore((s) => s.setScreenshot);
  const config = useAppStore((s) => s.config);
  const updateQuickSave = useAppStore((s) => s.updateQuickSave);
  const adaptToImage = useEditorStore((s) => s.adaptToImage);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [overlayBoot] = useState<OverlayBoot>(() => parseOverlayBoot());

  const startFullscreenOverlays = useCallback(async () => {
    try {
      await api.startDisplayPicker();
    } catch (e) {
      await api.showMain().catch(() => undefined);
      notify.error(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const startRegionOverlays = useCallback(async () => {
    try {
      await api.startRegionOverlays();
    } catch (e) {
      await api.showMain().catch(() => undefined);
      notify.error(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const startWindowOverlays = useCallback(async () => {
    try {
      await api.startWindowOverlays();
    } catch (e) {
      await api.showMain().catch(() => undefined);
      notify.error(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const importImage = useCallback(async () => {
    try {
      const shot = await importImageFromDialog();
      if (!shot) return;
      useEditorStore.getState().adaptToImage(shot);
      setScreenshot(shot);
      notify.success("Image imported");
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    }
  }, [setScreenshot]);

  // Drop any previously persisted settings from older builds.
  useEffect(() => {
    try {
      localStorage.removeItem("snipshot-config");
      localStorage.removeItem("snipshot-editor");
    } catch {
      /* ignore */
    }
  }, []);

  // Ctrl+O opens an image anywhere in the app.
  useEffect(() => {
    if (overlayBoot) return;
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "o") {
        e.preventDefault();
        void importImage();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [importImage, overlayBoot]);

  useEffect(() => {
    if (overlayBoot) {
      setReady(true);
      return;
    }

    let cancelled = false;
    const unlisten: (() => void)[] = [];

    (async () => {
      if (!config.quickSave.folder) {
        try {
          const folder = await api.defaultSaveFolder();
          if (!cancelled) updateQuickSave({ folder });
        } catch {
          /* ignore */
        }
      }

      try {
        await api.registerHotkeys(config.hotkeys);
      } catch (e) {
        console.warn("Hotkey registration failed", e);
      }

      if (cancelled) return;

      const onHotkeyFullscreen = await listen("hotkey:fullscreen", () => {
        void startFullscreenOverlays();
      });
      const onHotkeyRegion = await listen("hotkey:region", () => {
        void startRegionOverlays();
      });
      const onHotkeyWindow = await listen("hotkey:window", () => {
        void startWindowOverlays();
      });
      const onCaptureReady = await listen<CaptureResult>("capture-ready", (e) => {
        if (cancelled) return;
        adaptToImage(e.payload);
        setScreenshot(e.payload);
        // Auto-copy silently — no clipboard toast.
        if (useAppStore.getState().config.export.autoCopyToClipboard) {
          void api.copyImageClipboard(e.payload.data).catch(() => undefined);
        }
        notify.success("Captured", "capture-ready");
      });

      if (cancelled) {
        onHotkeyFullscreen();
        onHotkeyRegion();
        onHotkeyWindow();
        onCaptureReady();
        return;
      }
      unlisten.push(onHotkeyFullscreen, onHotkeyRegion, onHotkeyWindow, onCaptureReady);
      setReady(true);
    })();

    return () => {
      cancelled = true;
      unlisten.forEach((u) => u());
    };
  }, [
    config.hotkeys,
    config.quickSave.folder,
    overlayBoot,
    adaptToImage,
    setScreenshot,
    startFullscreenOverlays,
    startRegionOverlays,
    startWindowOverlays,
    updateQuickSave,
  ]);

  if (!ready) {
    return <div className="h-full w-full bg-[var(--color-bg)]" />;
  }

  if (overlayBoot) {
    return (
      <CaptureOverlay
        mode={overlayBoot.mode}
        displayIndex={overlayBoot.displayIndex}
      />
    );
  }

  return (
    <div className="flex h-full flex-col bg-[var(--color-bg)]">
      <TitleBar onSettings={() => setSettingsOpen(true)} />
      <div className="min-h-0 flex-1 overflow-hidden">
        {view === "editor" && <EditorView />}
        {view === "windows" && <WindowPicker />}
        {(view === "home" || view === "displays" || view === "overlay" || !view) && (
          <CaptureHome
            onFullscreen={startFullscreenOverlays}
            onRegion={startRegionOverlays}
            onWindow={startWindowOverlays}
            onImport={importImage}
          />
        )}
      </div>
      <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
      <UpdateChecker />
      <Toaster position="bottom-right" />
    </div>
  );
}
