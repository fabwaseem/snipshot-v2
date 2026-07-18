import type { ComponentType, SVGProps } from "react";
import type { IconProps, IconWeight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export type PhIconComponent = ComponentType<IconProps>;

interface PhIconProps extends Omit<IconProps, "weight"> {
  icon: PhIconComponent;
  /** Force fill (active / selected). Parent `.group` hover also fills. */
  active?: boolean;
  weight?: IconWeight;
  size?: number;
  className?: string;
}

/**
 * Phosphor icon that uses `fill` when active, or when a parent with
 * `group` is hovered / focus-visible. Hover the button — not just the SVG.
 */
export function PhIcon({
  icon: Icon,
  active = false,
  weight = "regular",
  size = 16,
  className,
  ...rest
}: PhIconProps) {
  if (active) {
    return (
      <Icon
        size={size}
        weight="fill"
        className={cn("shrink-0", className)}
        {...rest}
      />
    );
  }

  return (
    <span
      className={cn("relative inline-flex shrink-0", className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon
        size={size}
        weight={weight}
        className="transition-opacity duration-100 group-hover:opacity-0 group-focus-visible:opacity-0"
        {...rest}
      />
      <Icon
        size={size}
        weight="fill"
        className="pointer-events-none absolute left-0 top-0 opacity-0 transition-opacity duration-100 group-hover:opacity-100 group-focus-visible:opacity-100"
        {...rest}
      />
    </span>
  );
}

/** Static phosphor icon (no hover weight flip) — for decorative / inline use. */
export function Ph({
  icon: Icon,
  weight = "regular",
  size = 16,
  className,
  ...rest
}: {
  icon: PhIconComponent;
  weight?: IconWeight;
  size?: number;
  className?: string;
} & Omit<SVGProps<SVGSVGElement>, "ref">) {
  return (
    <Icon size={size} weight={weight} className={cn("shrink-0", className)} {...rest} />
  );
}
