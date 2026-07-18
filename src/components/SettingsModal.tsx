import { useEffect, useState } from "react";
import { getVersion } from "@tauri-apps/api/app";
import { open } from "@tauri-apps/plugin-dialog";
import { X } from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";
import { Field, Section, SelectField } from "@/components/ui/section";
import { Slider } from "@/components/ui/slider";
import { api } from "@/lib/api";
import { checkForAppUpdate } from "@/lib/updater";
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
  const [version, setVersion] = useState("…");
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  useEffect(() => {
    if (isOpen) setLocal(config);
  }, [isOpen, config]);

  useEffect(() => {
    void getVersion()
      .then(setVersion)
      .catch(() => setVersion("?"));
  }, []);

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
      <div className="panel w-full max-w-md p-4">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-semibold tracking-tight">Settings</h2>
            <p className="mt-0.5 text-[11px] text-[var(--color-muted)]">
              Hotkeys, save folder, export · v{version}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            title="Close"
            icon={X}
          />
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
                      defaultFormat:
                        e.target.value as AppConfig["export"]["defaultFormat"],
                    },
                  })
                }
              >
                <option value="png">PNG</option>
                <option value="jpeg">JPEG</option>
                <option value="webp">WebP</option>
              </SelectField>
              {(local.export.defaultFormat === "jpeg" ||
                local.export.defaultFormat === "webp") && (
                <div className="min-w-0 flex-1">
                  <Slider
                    compact
                    label={
                      local.export.defaultFormat === "webp"
                        ? "WebP quality"
                        : "JPEG quality"
                    }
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
              )}
            </div>
          </Section>

          <Section label="Updates">
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 text-[12px] text-[var(--color-muted)]">
                Check snipshot-releases for a newer build
              </p>
              <Button
                variant="secondary"
                size="sm"
                disabled={checkingUpdate}
                onClick={async () => {
                  setCheckingUpdate(true);
                  try {
                    const msg = await checkForAppUpdate(true);
                    if (/latest/i.test(msg)) notify.success(msg);
                    else if (/failed|error/i.test(msg)) notify.error(msg);
                    else if (msg) notify.info(msg);
                  } finally {
                    setCheckingUpdate(false);
                  }
                }}
              >
                {checkingUpdate ? "Checking…" : "Check"}
              </Button>
            </div>
          </Section>

          <label className="flex items-center gap-2 rounded-[10px] border border-[var(--color-border)] bg-[var(--color-inset)] px-3 py-2.5 text-[12px]">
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

        <div className="mt-5 flex justify-end gap-1.5">
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={save}>Save</Button>
        </div>
      </div>
    </div>
  );
}
