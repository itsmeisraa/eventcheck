import React from "react";
import { cn } from "../lib/utils";

export interface CardProps {
  className?: string;
  children: React.ReactNode;
}

export const Card = React.forwardRef<
  HTMLDivElement,
  CardProps
>(({ className, children }, ref) => {
  return (
    <div
      ref={ref}
      className={cn(
        "rounded-lg border border-background bg-background p-6 shadow-sm",
        className,
      )}
    >
      {children}
    </div>
  );
});

Card.displayName = "Card";

export const CardHeader = (props: React.HTMLAttributes<HTMLDivElement>) => {
  return <div className="flex flex-col space-y-1.5 pt-0.5 pb-6" {...props} />;
};

export const CardTitle = (props: React.HTMLAttributes<HTMLDivElement>) => {
  return <div className="text-lg font-medium truncate" {...props} />;
};

export const CardContent = (props: React.HTMLAttributes<HTMLDivElement>) => {
  return <div className="pt-1.5 pb-0.5" {...props} />;
};

export { cn };