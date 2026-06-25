import Image from "next/image";
import { cn } from "@/lib/utils";

type LogoProps = {
  className?: string;
  size?: "sm" | "md" | "lg";
  showText?: boolean;
  variant?: "default" | "hero";
};

const sizes = {
  sm: { px: 22, text: "text-sm", tag: "text-[9px]" },
  md: { px: 30, text: "text-lg", tag: "text-[10px]" },
  lg: { px: 40, text: "text-2xl", tag: "text-[10px]" },
};

export function Logo({ className, size = "md", showText = true, variant = "default" }: LogoProps) {
  const s = sizes[size];
  const isHero = variant === "hero";

  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div
        className={cn(
          "relative shrink-0",
          isHero && "border border-white/12 bg-black/30 p-1"
        )}
      >
        <Image
          src="/brand-mark.png"
          alt=""
          width={s.px}
          height={s.px}
          className="rounded-none object-contain"
          aria-hidden
        />
      </div>
      {showText && (
        <div className="flex flex-col gap-0.5">
          <span
            className={cn(
              "font-brutal leading-none text-foreground",
              s.text,
              isHero && "tracking-[0.02em]"
            )}
          >
            CINECOUCH
          </span>
          {isHero && (
            <span className={cn("label text-muted-faint", s.tag)}>
              PRIVATE SCREENING ROOM
            </span>
          )}
        </div>
      )}
    </div>
  );
}
