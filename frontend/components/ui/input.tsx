import { cn } from "@/lib/utils";
import { forwardRef, type InputHTMLAttributes } from "react";

type InputProps = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, ...props },
  ref
) {
  return (
    <input
      ref={ref}
      className={cn(
        "w-full rounded-none border-2 border-white/[0.08] bg-white/[0.04] px-3 py-2.5 font-mono text-sm font-medium text-foreground",
        "placeholder:text-muted-faint placeholder:uppercase placeholder:text-xs",
        "focus:border-white focus:outline-none",
        "transition-colors duration-150",
        className
      )}
      {...props}
    />
  );
});
