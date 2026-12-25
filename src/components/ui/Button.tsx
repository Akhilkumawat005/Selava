import React from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg" | "icon";
  busy?: boolean;
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  busy = false,
  className,
}: {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  busy?: boolean;
  className?: string;
}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-pill font-semibold transition-all duration-120 ease-out active:scale-[0.97] select-none whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-55 disabled:border-dashed",
    busy && "opacity-75 cursor-wait",
    variant === "primary" && "bg-fg text-bg hover:bg-hover",
    variant === "secondary" &&
      "bg-transparent text-fg border border-line hover:border-fg",
    variant === "ghost" && "bg-transparent text-fg hover:bg-card",
    variant === "danger" &&
      "bg-err-bg text-err-fg border border-err-line hover:opacity-90",
    size === "sm" && "h-10 px-4 text-sm",
    size === "md" && "h-[52px] px-6 text-[15px]",
    size === "lg" && "h-[60px] px-8 text-[15px]",
    size === "icon" && "h-11 w-11 p-0",
    className
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = "primary", size = "md", busy = false, className, children, ...props }, ref) => {
    return (
      <button
        ref={ref}
        aria-busy={busy || undefined}
        className={buttonClasses({ variant, size, busy, className })}
        {...props}
      >
        {busy && (
          <span
            aria-hidden="true"
            className="h-4 w-4 rounded-full border-2 border-current border-t-transparent animate-spin"
          />
        )}
        {children}
      </button>
    );
  }
);
Button.displayName = "Button";
