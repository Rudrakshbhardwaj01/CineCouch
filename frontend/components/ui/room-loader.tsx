"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";

type RoomLoaderProps = {
  label?: string;
  steps?: string[];
  className?: string;
};

const DEFAULT_STEPS = ["ALLOCATING", "CONNECTING", "READY"];

export function RoomLoader({
  label = "OPENING ROOM",
  steps = DEFAULT_STEPS,
  className,
}: RoomLoaderProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const stepTimer = setInterval(() => {
      setStepIndex((i) => (i + 1) % steps.length);
    }, 1400);
    const tickTimer = setInterval(() => {
      setTick((t) => (t + 1) % 8);
    }, 180);
    return () => {
      clearInterval(stepTimer);
      clearInterval(tickTimer);
    };
  }, [steps.length]);

  return (
    <div
      className={cn(
        "flex min-h-screen flex-col items-center justify-center px-6",
        className
      )}
    >
      <div className="w-full max-w-md border-2 border-white bg-black/80 p-8 shadow-[8px_8px_0_rgba(255,255,255,0.15)]">
        <div className="flex items-start justify-between gap-4 border-b-2 border-white/20 pb-6">
          <div className="flex items-center gap-4">
            <div className="relative h-14 w-14 shrink-0 border-2 border-white/30 bg-black p-1">
              <Image
                src="/brand-mark.png"
                alt=""
                fill
                className="object-contain"
                aria-hidden
                priority
              />
            </div>
            <div>
              <p className="font-brutal text-2xl leading-none text-foreground">{label}</p>
              <p className="label mt-2 text-muted">{steps[stepIndex]}</p>
            </div>
          </div>
          <span className="font-brutal text-3xl text-white/20">◼</span>
        </div>

        <div className="mt-6 flex gap-1.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className={cn(
                "h-3 flex-1 border-2 border-white/25 transition-colors duration-150",
                i <= tick ? "bg-white" : "bg-transparent"
              )}
            />
          ))}
        </div>

        <div className="mt-6 flex items-center justify-between border-t-2 border-white/10 pt-4">
          <p className="label text-muted-faint">CINECOUCH / PRIVATE</p>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 animate-pulse-dot bg-white" />
            <span className="label text-muted">WORKING</span>
          </div>
        </div>
      </div>
    </div>
  );
}
