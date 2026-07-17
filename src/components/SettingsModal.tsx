import { useEffect, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Button } from "@/components/ui/button";
import { Field, Section, SelectField } from "@/components/ui/section";
import { Slider } from "@/components/ui/slider";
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="surface w-full max-w-md p-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-[15px] font-semibold">Settings</h2>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="space-y-4 text-[13px]">
          <Section label="Hotkeys">
            <div className="space-y-1.5">
              {(
                [
                  ["fullscreen", "Fullscreen"],
                  ["region", "Region"],
                  ["window", "Window"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="text-[12px] text-[var(--color-muted)]">
                    {label}
                  </span>
                  <Field
                    className="w-48 font-mono text-[11px]"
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
          </Section>

          <Section label="Quick save">
            <div className="flex gap-1.5">
              <Field
                className="flex-1"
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
            <SelectField
              className="mt-1.5"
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
            </SelectField>
          </Section>

          <Section label="Export">
            <div className="flex items-center gap-2">
              <SelectField
                className="w-24"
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
              </SelectField>
              <div className="min-w-0 flex-1">
                <Slider
                  compact
                  label="JPEG quality"
                  value={local.export.jpegQuality}
                  min={50}
                  max={100}
                  onChange={(v) =>
                    setLocal({
                      ...local,
                      export: { ...local.export, jpegQuality: v },
                    })
                  }
                />
              </div>
            </div>
          </Section>

          <label className="flex items-center gap-2 text-[12px]">
            <input
              type="checkbox"
              className="accent-[var(--color-accent)]"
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
        </div>

        <div className="mt-4 flex justify-end gap-1.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save</Button>
        </div>
      </div>
    </div>
  );
}
