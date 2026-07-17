import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { notify } from "@/lib/toast";
import { useAppStore } from "@/stores/app";
import type { AppConfig } from "@/types";

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsModal({ open: isOpen, onClose }: SettingsModalProps) {
  const config = useAppStore((s) => s.config);
  const updateHotkeys = useAppStore((s) => s.updateHotkeys);
  const updateExport = useAppStore((s) => s.updateExport);
  const updateQuickSave = useAppStore((s) => s.updateQuickSave);
  const updateStartup = useAppStore((s) => s.updateStartup);
  const [local, setLocal] = useState<AppConfig>(config);

  useEffect(() => {
    if (isOpen) setLocal(config);
  }, [isOpen, config]);

  if (!isOpen) return null;

  async function save() {
    updateHotkeys(local.hotkeys);
    updateExport(local.export);
    updateQuickSave(local.quickSave);
    updateStartup(local.startup);
    try {
      await api.registerHotkeys(local.hotkeys);
      notify.success("Settings saved");
      onClose();
    } catch (e) {
      notify.error(e instanceof Error ? e.message : String(e));
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-6">
      <div className="glass-strong w-full max-w-lg p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Settings</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="space-y-5 text-sm">
          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Hotkeys
            </h3>
            <div className="space-y-2">
              {(
                [
                  ["fullscreen", "Fullscreen"],
                  ["region", "Region"],
                  ["window", "Window"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="flex items-center justify-between gap-3">
                  <span>{label}</span>
                  <input
                    className="glass-chip h-8 w-56 rounded-lg px-2 font-mono text-xs"
                    value={local.hotkeys[key]}
                    onChange={(e) =>
                      setLocal({
                        ...local,
                        hotkeys: { ...local.hotkeys, [key]: e.target.value },
                      })
                    }
                  />
                </label>
              ))}
            </div>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Quick save
            </h3>
            <div className="flex gap-2">
              <input
                className="glass-chip h-8 flex-1 rounded-lg px-2 text-xs"
                value={local.quickSave.folder}
                placeholder="Pictures/Snipshot"
                onChange={(e) =>
                  setLocal({
                    ...local,
                    quickSave: { ...local.quickSave, folder: e.target.value },
                  })
                }
              />
              <Button
                variant="secondary"
                size="sm"
                onClick={async () => {
                  const dir = await open({ directory: true, multiple: false });
                  if (typeof dir === "string") {
                    setLocal({
                      ...local,
                      quickSave: { ...local.quickSave, folder: dir },
                    });
                  }
                }}
              >
                Browse
              </Button>
            </div>
            <select
              className="glass-chip mt-2 h-8 w-full rounded-lg px-2 text-xs"
              value={local.quickSave.pattern}
              onChange={(e) =>
                setLocal({
                  ...local,
                  quickSave: {
                    ...local.quickSave,
                    pattern: e.target.value as AppConfig["quickSave"]["pattern"],
                  },
                })
              }
            >
              <option value="timestamp">Timestamp</option>
              <option value="date">Date</option>
              <option value="increment">Increment</option>
            </select>
          </section>

          <section>
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Export
            </h3>
            <div className="flex items-center gap-3">
              <select
                className="glass-chip h-8 rounded-lg px-2 text-xs"
                value={local.export.defaultFormat}
                onChange={(e) =>
                  setLocal({
                    ...local,
                    export: {
                      ...local.export,
                      defaultFormat: e.target.value as "png" | "jpeg",
                    },
                  })
                }
              >
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
              </select>
              <label className="flex flex-1 items-center gap-2 text-xs text-[var(--color-muted)]">
                JPEG quality
                <input
                  type="range"
                  min={50}
                  max={100}
                  value={local.export.jpegQuality}
                  onChange={(e) =>
                    setLocal({
                      ...local,
                      export: {
                        ...local.export,
                        jpegQuality: Number(e.target.value),
                      },
                    })
                  }
                  className="flex-1 accent-[var(--color-accent)]"
                />
                <span className="w-8">{local.export.jpegQuality}</span>
              </label>
            </div>
          </section>

          <section>
            <label className="flex items-center gap-2 text-xs">
              <input
                type="checkbox"
                checked={local.startup.closeToTray}
                onChange={(e) =>
                  setLocal({
                    ...local,
                    startup: { ...local.startup, closeToTray: e.target.checked },
                  })
                }
              />
              Close button hides to tray
            </label>
          </section>
        </div>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save</Button>
        </div>
      </div>
    </div>
  );
}
