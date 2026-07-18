import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { PhIcon, type PhIconComponent } from "@/components/ui/icon";

const buttonVariants = cva(
  "group inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[10px] text-[12px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--color-accent)] disabled:pointer-events-none disabled:opacity-40 active:scale-[0.98]",
  {
    variants: {
      variant: {
        default:
          "bg-[var(--color-accent)] text-[var(--color-accent-ink)] hover:brightness-110",
        secondary:
          "border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-fg)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface)]",
        ghost:
          "text-[var(--color-muted)] hover:bg-white/6 hover:text-[var(--color-fg)]",
        danger:
          "bg-[var(--color-danger)]/15 text-[var(--color-danger)] hover:bg-[var(--color-danger)]/25",
        soft:
          "bg-[var(--color-accent-soft)] text-[var(--color-accent)] hover:bg-[var(--color-accent)]/25",
      },
      size: {
        default: "h-8 px-3",
        sm: "h-7 px-2.5 text-[11px]",
        lg: "h-10 px-3.5 text-[13px]",
        icon: "h-9 w-9",
        "icon-sm": "h-8 w-8",
      },
    },
    compoundVariants: [
      {
        variant: "ghost",
        size: "icon",
        class:
          "border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-fg)]",
      },
      {
        variant: "ghost",
        size: "icon-sm",
        class:
          "border border-[var(--color-border)] bg-[var(--color-surface-2)] text-[var(--color-muted)] hover:border-[var(--color-border-strong)] hover:bg-[var(--color-surface-2)] hover:text-[var(--color-fg)]",
      },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  icon?: PhIconComponent;
  iconActive?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      icon,
      iconActive,
      children,
      ...props
    },
    ref,
  ) => {
    const Comp = asChild ? Slot : "button";
    const iconOnly = size === "icon" || size === "icon-sm";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {icon && (
          <PhIcon
            icon={icon}
            active={iconActive}
            size={iconOnly ? 16 : 14}
          />
        )}
        {children}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { buttonVariants };
