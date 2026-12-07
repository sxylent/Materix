import { Slot } from "@radix-ui/react-slot";
import * as React from "react";

import { cn } from "@/lib/utils";

type Variant = "default" | "secondary" | "ghost" | "destructive" | "link";
type Size = "sm" | "md" | "icon";

const variantClasses: Record<Variant, string> = {
  default:
    "bg-indigo-600 text-white hover:bg-indigo-700 focus-visible:outline-indigo-600",
  secondary:
    "border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50 focus-visible:outline-zinc-400",
  ghost:
    "text-zinc-700 hover:bg-zinc-100 focus-visible:outline-zinc-400",
  destructive:
    "bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600",
  link: "text-indigo-600 underline-offset-4 hover:underline focus-visible:outline-indigo-600",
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
          "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50",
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
