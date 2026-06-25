import { cn } from "@/lib/utils";
import type { HTMLAttributes } from "react";

type BadgeProps = HTMLAttributes<HTMLSpanElement> & {
  variant?: "default" | "accent" | "host";
};

export function Badge({ className, variant = "default", children, ...props }: BadgeProps) {
  const variants = {
    default: "bg-white/[0.05] text-muted border-white/20",
    accent: "bg-white/[0.1] text-foreground border-white/30",
    host: "bg-white text-black border-white",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-none border-2 px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
