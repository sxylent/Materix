import { Slot } from "@radix-ui/react-slot";
import * as React from "react";

import { cn } from "@/lib/utils";

type Variant = "default" | "secondary" | "ghost" | "destructive" | "link";
type Size = "sm" | "md" | "icon";

const variantClasses: Record<Variant, string> = {
  default:
    "bg-cta-coral text-white shadow-warm hover:brightness-95 focus-visible:outline-brand",
  secondary:
    "border border-border bg-surface text-fg shadow-xs hover:bg-surface-tint focus-visible:outline-brand",
  ghost:
    "text-fg-secondary hover:bg-surface-tint hover:text-fg focus-visible:outline-brand",
  destructive:
    "bg-danger text-white hover:bg-danger-hover focus-visible:outline-danger",
  link: "text-brand underline-offset-4 hover:text-brand-hover hover:underline focus-visible:outline-brand",
};

const sizeClasses: Record<Size, string> = {
  sm: "h-8 px-3 text-xs",
  md: "h-10 px-4 text-sm",
  icon: "size-10",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "md",
      asChild = false,
      type,
      ...props
    },
    ref,
  ) => {
    const Component = asChild ? Slot : "button";

    return (
      <Component
        ref={ref}
        type={asChild ? undefined : (type ?? "button")}
        className={cn(
          "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-[background-color,box-shadow,transform,color] duration-200 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
          variantClasses[variant],
          sizeClasses[size],
          className,
        )}
        {...props}
      />
    );
  },
);

Button.displayName = "Button";

export { Button };
