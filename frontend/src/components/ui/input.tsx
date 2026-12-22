import React from "react";
import { cn } from "../lib/utils";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  asChild?: boolean;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type = "text", placeholder, value, onChange, ...props }) => {
    return (
      <input
        type={type}
        className={cn(
          "block w-full rounded-md border border-border bg-background px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none",
          className,
        )}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        {...props}
      />
    );
  },
);

Input.displayName = "Input";
