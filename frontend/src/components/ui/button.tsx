import React from "react";
import { cn } from "../lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "danger" | "link" | "outline";
  size?: "default" | "sm" | "lg";
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, children, variant = "default", size = "default", ...props }, ref) => {
    const variantClasses =
      variant === "default"
        ? "bg-primary text-primary-foreground hover:bg-primary/90"
        : variant === "secondary"
          ? "bg-secondary text-secondary-foreground hover:bg-secondary/80"
          : variant === "danger"
            ? "bg-destructive text-destructive-foreground hover:bg-destructive/90"
            : variant === "link"
              ? "underline underline-offset-2 text-primary hover:text-primary/90"
              : variant === "outline"
                ? "border border-border border-background rounded-md px-3 py-1.5 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                : "";

    const sizeClasses =
      size === "sm" ? "h-8 px-3 text-xs" : size === "lg" ? "h-11 px-6 text-base" : "h-10 px-4 py-2";

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
          variantClasses,
          sizeClasses,
          className,
        )}
        {...props}
      >
        {children}
      </button>
    );
  },
);

Button.displayName = "Button";
export { cn };
