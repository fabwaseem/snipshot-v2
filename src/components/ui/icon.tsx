import {
  useState,
  type ComponentType,
  type SVGProps,
} from "react";
import type { IconProps, IconWeight } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";

export type PhIconComponent = ComponentType<IconProps>;

interface PhIconProps extends Omit<IconProps, "weight"> {
  icon: PhIconComponent;
  /** Force fill (active / selected). Hover also fills unless disabled. */
  active?: boolean;
  weight?: IconWeight;
  size?: number;
  className?: string;
}

/**
 * Phosphor icon that uses `fill` on active and hover, `regular` otherwise.
 * Drop this in toolbars, tabs, and toggles so weight conveys state.
 */
export function PhIcon({
  icon: Icon,
  active = false,
  weight = "regular",
  size = 16,
  className,
  onMouseEnter,
  onMouseLeave,
  ...rest
}: PhIconProps) {
  const [hovered, setHovered] = useState(false);
  const resolved: IconWeight = active || hovered ? "fill" : weight;

  return (
    <Icon
      size={size}
      weight={resolved}
      className={cn("shrink-0", className)}
      onMouseEnter={(e) => {
        setHovered(true);
        onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        setHovered(false);
        onMouseLeave?.(e);
      }}
      {...rest}
    />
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
