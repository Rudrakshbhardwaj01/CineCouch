"use client";

import { useState } from "react";
import { motion, useScroll, useMotionValueEvent } from "framer-motion";
import { Logo } from "@/components/ui/logo";

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (latest) => {
    setScrolled(latest > 60);
  });

  return (
    <motion.nav
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6 }}
      aria-label="Main navigation"
      className={`fixed left-0 right-0 top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-white/[0.06] bg-[#0c0c0e]/80 backdrop-blur-xl"
          : "bg-transparent"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 sm:px-8">
        <a href="/" className="transition-opacity hover:opacity-70">
          <Logo size="sm" showText variant="hero" />
        </a>
        <div className="flex items-center gap-6">
          <a
            href="#create"
            className="hidden font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-white/40 transition-colors hover:text-white/70 sm:inline"
          >
            How it works
          </a>
          <a
            href="/room/create"
            className="landing-btn-primary !gap-2 !rounded-lg !px-4 !py-2 !text-[0.7rem]"
          >
            Launch Room
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-40">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </a>
        </div>
      </div>
    </motion.nav>
  );
}
