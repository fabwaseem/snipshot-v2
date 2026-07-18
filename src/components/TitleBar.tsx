import {
  Camera,
  GearSix,
  Minus,
  Square,
  X,
} from "@phosphor-icons/react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Button } from "@/components/ui/button";
import { PhIcon } from "@/components/ui/icon";
import { cn } from "@/lib/utils";

interface TitleBarProps {
  onSettings?: () => void;
  className?: string;
}

export function TitleBar({ onSettings, className }: TitleBarProps) {
  const win = getCurrentWindow();

  return (
    <div
      className={cn(
        "flex h-11 shrink-0 items-center justify-between gap-2 px-2.5",
        className,
      )}
      data-tauri-drag-region
    >
      <div
        className="pointer-events-none flex items-center gap-2"
        data-tauri-drag-region
      >
        <div className="flex h-8 w-8 items-center justify-center rounded-[10px] border border-[var(--color-border)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
          <PhIcon icon={Camera} active size={15} />
        </div>
        <div className="flex flex-col leading-none">
          <span className="text-[12px] font-semibold tracking-tight text-[var(--color-fg)]">
            Snipshot
          </span>
          <span className="mt-0.5 text-[9px] font-medium uppercase tracking-[0.14em] text-[var(--color-faint)]">
            Capture
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1">
        {onSettings && (
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onSettings}
            title="Settings"
            icon={GearSix}
          />
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => win.minimize()}
          title="Minimize"
          icon={Minus}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => win.toggleMaximize()}
          title="Maximize"
          icon={Square}
        />
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={() => win.hide()}
          title="Close to tray"
          icon={X}
          className="hover:border-[var(--color-danger)]/40 hover:bg-[var(--color-danger)]/15 hover:text-[var(--color-danger)]"
        />
      </div>
    </div>
  );
}
