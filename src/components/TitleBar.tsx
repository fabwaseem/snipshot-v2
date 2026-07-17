import {
  Minus,
  Square,
  X,
  Settings,
  Camera,
} from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { Button } from "@/components/ui/button";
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
        "flex h-11 shrink-0 items-center justify-between border-b border-[var(--color-border)] px-3",
        className,
      )}
      data-tauri-drag-region
    >
      <div className="flex items-center gap-2 pointer-events-none" data-tauri-drag-region>
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--color-accent-soft)] text-[var(--color-accent)]">
          <Camera className="h-4 w-4" />
        </div>
        <span className="text-sm font-semibold tracking-wide">Snipshot</span>
      </div>

      <div className="flex items-center gap-1">
        {onSettings && (
          <Button variant="ghost" size="icon" onClick={onSettings} title="Settings">
            <Settings className="h-4 w-4" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => win.minimize()}
          title="Minimize"
        >
          <Minus className="h-4 w-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => win.toggleMaximize()}
          title="Maximize"
        >
          <Square className="h-3.5 w-3.5" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => win.hide()}
          title="Close to tray"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
