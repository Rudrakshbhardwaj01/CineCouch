"use client";

import { useRef, useCallback, type ReactNode } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "framer-motion";

type BrowserMockupProps = {
  children?: ReactNode;
  url?: string;
  className?: string;
};

export function BrowserMockup({ children, url = "cinecouch.app/room/xK9m2", className = "" }: BrowserMockupProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);

  const rotateX = useSpring(useTransform(mouseY, [-0.5, 0.5], [3, -3]), { stiffness: 200, damping: 30 });
  const rotateY = useSpring(useTransform(mouseX, [-0.5, 0.5], [-3, 3]), { stiffness: 200, damping: 30 });

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    mouseX.set(x);
    mouseY.set(y);
  }, [mouseX, mouseY]);

  const handleMouseLeave = useCallback(() => {
    mouseX.set(0);
    mouseY.set(0);
  }, [mouseX, mouseY]);

  return (
    <motion.div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ rotateX, rotateY, transformPerspective: 1200, willChange: "transform" }}
      className={className}
      initial={{ opacity: 0, scale: 0.88, y: 30 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.9, delay: 0.3 }}
    >
      <div
        className="animate-float-y overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0a0a0c]"
        style={{ animationDuration: "4.5s", boxShadow: "0 0 0 1px rgba(255,255,255,0.04), 0 24px 64px rgba(0,0,0,0.55), 0 8px 24px rgba(0,0,0,0.35), 0 0 120px rgba(255,255,255,0.02)" }}
      >
        <div className="flex items-center gap-3 border-b border-white/[0.06] bg-[#0e0e10] px-4 py-2.5">
          <div className="flex items-center gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-[#555]" />
            <div className="h-2.5 w-2.5 rounded-full bg-[#444]" />
            <div className="h-2.5 w-2.5 rounded-full bg-[#666]" />
          </div>
          <div className="flex-1">
            <div className="mx-auto flex max-w-[280px] items-center gap-2 rounded-md border border-white/[0.06] bg-white/[0.03] px-3 py-1">
              <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-white/20">
                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
                <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
              </svg>
              <span className="truncate font-mono text-[10px] font-medium text-white/35">{url}</span>
            </div>
          </div>
          <div className="w-12" />
        </div>

        <div className="flex">
          <div className="flex-1 min-w-0">
            {children || <MockupPlayer />}
          </div>
          <div className="hidden w-[180px] shrink-0 border-l border-white/[0.06] md:block">
            <MockupSidebar />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function MockupPlayer() {
  return (
    <div className="relative aspect-video bg-[#050507]">
      <div className="absolute inset-0 bg-gradient-to-br from-white/[0.02] via-transparent to-black/40" />
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border border-white/10 bg-white/[0.06]">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="white" fillOpacity="0.7">
              <polygon points="6,3 20,12 6,21" />
            </svg>
          </div>
          <span className="landing-section-label mt-1">SYNCED PLAYBACK</span>
        </div>
      </div>
      <div className="absolute bottom-0 left-0 right-0">
        <div className="h-[3px] bg-white/[0.06]">
          <div className="animate-progress h-full w-[38%] bg-gradient-to-r from-[#999] to-[#777]" />
        </div>
        <div className="flex items-center justify-between bg-black/60 px-3 py-1.5 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="white" fillOpacity="0.5">
              <polygon points="6,3 20,12 6,21" />
            </svg>
            <span className="font-mono text-[9px] font-semibold text-white/40">12:34</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="h-1.5 w-1.5 rounded-full bg-foreground" />
            <span className="font-mono text-[9px] font-bold text-foreground/80">LIVE</span>
            <span className="font-mono text-[8px] text-white/25">· SYNCED</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function MockupSidebar() {
  return (
    <div className="flex flex-col divide-y divide-white/[0.06]">
      <div className="p-3">
        <div className="flex items-center justify-between">
          <span className="font-brutal text-[10px] text-white/50">HERE</span>
          <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[8px] font-bold text-white/30">4/4</span>
        </div>
        <div className="mt-2.5 flex flex-col gap-1.5">
          {[
            { name: "ALEX", color: "#888", host: true },
            { name: "SAM", color: "#aaa", host: false },
            { name: "JORDAN", color: "#666", host: false },
            { name: "RILEY", color: "#bbb", host: false },
          ].map((p) => (
            <div key={p.name} className="flex items-center gap-2 rounded-md px-2 py-1.5">
              <div className="flex h-5 w-5 items-center justify-center rounded-full text-[7px] font-bold text-white" style={{ backgroundColor: p.color }}>
                {p.name[0]}
              </div>
              <span className="flex-1 truncate font-mono text-[9px] font-semibold text-white/50">{p.name}</span>
              {p.host && <span className="rounded-sm bg-white px-1 py-0.5 font-mono text-[6px] font-black text-black">HOST</span>}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col p-3">
        <span className="font-brutal text-[10px] text-white/50">CHAT</span>
        <div className="mt-2 flex flex-col gap-2">
          {[
            { name: "SAM", msg: "this scene is insane", color: "#aaa" },
            { name: "JORDAN", msg: "wait for it...", color: "#666" },
            { name: "RILEY", msg: "🔥🔥🔥", color: "#bbb" },
          ].map((c, i) => (
            <div key={i} className="flex items-start gap-1.5">
              <div className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded-full text-[5px] font-bold text-white" style={{ backgroundColor: c.color }}>
                {c.name[0]}
              </div>
              <div>
                <span className="font-mono text-[8px] font-bold text-white/45">{c.name}</span>
                <p className="font-mono text-[8px] text-white/30">{c.msg}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
