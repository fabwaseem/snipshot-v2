import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cn } from "@/lib/utils";

const GAP = 10;
const EXIT_MS = 200;

interface SidePopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: React.RefObject<HTMLElement | null>;
  width?: number;
  /** Estimated height used to keep the panel in the viewport. */
  maxHeight?: number;
  className?: string;
  children: React.ReactNode;
}

/**
 * Popover anchored to the right of the sidebar (with a small gap), with
 * fade + slide-down enter and reverse exit.
 */
export function SidePopover({
  open,
  onClose,
  anchorRef,
  width = 236,
  maxHeight = 560,
  className,
  children,
}: SidePopoverProps) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const menuRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);

  useEffect(() => {
    if (open) {
      closingRef.current = false;
      setMounted(true);
      // Wait until the closed state is painted, then open so CSS can interpolate.
      const id = requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
      return () => cancelAnimationFrame(id);
    }

    setVisible(false);
    if (!mounted) return;

    closingRef.current = true;
    const t = window.setTimeout(() => {
      setMounted(false);
      closingRef.current = false;
    }, EXIT_MS);
    return () => window.clearTimeout(t);
    // mount/unmount is driven by `open` only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!mounted) return;

    function place() {
      const btn = anchorRef.current;
      if (!btn) return;
      const btnRect = btn.getBoundingClientRect();
      const aside = btn.closest("aside");
      const asideRect = aside?.getBoundingClientRect();

      let left = (asideRect?.right ?? btnRect.right) + GAP;
      if (left + width > window.innerWidth - 12) {
        left = Math.max(12, window.innerWidth - width - 12);
      }

      let top = btnRect.top;
      const maxTop =
        window.innerHeight - Math.min(maxHeight, window.innerHeight - 24) - 12;
      if (top > maxTop) top = Math.max(12, maxTop);
      if (top < 12) top = 12;

      setPos({ top, left });
    }

    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [mounted, anchorRef, width, maxHeight]);

  useEffect(() => {
    if (!mounted) return;
    function onDown(e: MouseEvent) {
      if (closingRef.current || !visible) return;
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || anchorRef.current?.contains(t)) return;
      onClose();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [mounted, visible, onClose, anchorRef]);

  if (!mounted) return null;

  return createPortal(
    <div
      ref={menuRef}
      className={cn(
        "frost fixed z-[99999] overflow-hidden will-change-[opacity,transform]",
        "rounded-[14px] border border-[var(--color-border)] bg-[var(--color-surface)]/95 shadow-[0_16px_48px_rgba(0,0,0,0.55)] backdrop-blur-md",
        className,
      )}
      style={{
        top: pos.top,
        left: pos.left,
        width,
        maxHeight: `min(80vh, ${maxHeight}px)`,
        opacity: visible ? 1 : 0,
        // Use classic `transform` (not Tailwind `translate`) so the slide
        // actually interpolates with the opacity fade.
        transform: visible ? "translateY(0)" : "translateY(-10px)",
        transition:
          "opacity 200ms cubic-bezier(0.22, 1, 0.36, 1), transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
      }}
    >
      {children}
    </div>,
    document.body,
  );
}
