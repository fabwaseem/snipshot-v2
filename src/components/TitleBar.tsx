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
        "flex h-9 shrink-0 items-center justify-between border-b border-[var(--color-border)] bg-[var(--color-surface)] px-2",
        className,
      )}
      data-tauri-drag-region
    >
      <div
        className="pointer-events-none flex items-center gap-1.5"
        data-tauri-drag-region
      >
        <div className="flex h-5 w-5 items-center justify-center rounded-[var(--radius-xs)] bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
          <PhIcon icon={Camera} active size={12} />
        </div>
        <span className="text-[12px] font-semibold tracking-tight">Snipshot</span>
      </div>

      <div className="flex items-center gap-0.5">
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
          className="hover:bg-[var(--color-danger)]/20 hover:text-[var(--color-danger)]"
        />
      </div>
    </div>
  );
}
