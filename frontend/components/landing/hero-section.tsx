"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { BrowserMockup } from "./browser-mockup";
import { MockupParticipants } from "./mockup-participants";
import { ConnectionLines } from "./connection-line";
import { fetchRoom } from "@/lib/api/rooms";
import { parseRoomIdFromInput } from "@/lib/room/parse-room-id";

const containerVariants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.1, delayChildren: 0.15 },
  },
};

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.7 } },
};

function CreateRoomButton() {
  const router = useRouter();

  useEffect(() => {
    router.prefetch("/room/create");
  }, [router]);

  return (
    <button type="button" className="landing-btn-primary group" onClick={() => router.push("/room/create")}>
      CREATE ROOM
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="opacity-40 transition-transform duration-300 group-hover:translate-x-0.5">
        <path d="M5 12h14M12 5l7 7-7 7" />
      </svg>
    </button>
  );
}

function JoinRoomPanel() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const roomId = parseRoomIdFromInput(input);
    if (!roomId) {
      setError("Enter a valid room link or ID");
      return;
    }
    setChecking(true);
    try {
      const room = await fetchRoom(roomId);
      if (!room) {
        setError("Room not found or expired");
        return;
      }
      router.push(`/room/${roomId}`);
    } catch {
      setError("Could not reach server");
    } finally {
      setChecking(false);
    }
  };

  return (
    <motion.form
      onSubmit={handleJoin}
      initial={{ opacity: 0, height: 0, marginTop: 0 }}
      animate={{ opacity: 1, height: "auto", marginTop: 12 }}
      exit={{ opacity: 0, height: 0, marginTop: 0 }}
      transition={{ duration: 0.3 }}
      className="landing-card overflow-hidden p-4 sm:p-5"
      aria-label="Join an existing room"
    >
      <p className="landing-section-label mb-1">JOIN EXISTING ROOM</p>
      <p className="mb-3 font-mono text-[11px] text-white/30">Paste a room link or room ID</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ROOM LINK OR ID"
          aria-label="Room link or room ID"
          className="landing-input flex-1"
          disabled={checking}
        />
        <button
          type="submit"
          disabled={checking || !input.trim()}
          className="landing-btn-ghost !py-2 !text-[0.7rem] disabled:opacity-30"
        >
          {checking ? "..." : "JOIN"}
        </button>
      </div>
      {error && (
        <p className="mt-3 rounded-lg border border-muted/30 bg-muted/10 px-3 py-2 font-mono text-[11px] font-semibold text-muted" role="alert">
          {error}
        </p>
      )}
    </motion.form>
  );
}

const tags = ["SYNCED YOUTUBE", "LIVE CHAT", "4 MAX"];

export function HeroSection() {
  const searchParams = useSearchParams();
  const serverError = searchParams.get("error") === "server";
  const [showJoin, setShowJoin] = useState(false);

  return (
    <section aria-labelledby="hero-heading" className="relative flex min-h-screen flex-col justify-center overflow-hidden pt-20">
      <div className="landing-glow animate-glow-pulse absolute -right-40 top-[15%] h-[500px] w-[500px] bg-white/[0.015] opacity-60" aria-hidden />
      <div className="landing-glow animate-glow-pulse absolute -left-32 bottom-[20%] h-[400px] w-[400px] bg-white/[0.015] opacity-60" style={{ animationDelay: "1.5s" }} aria-hidden />

      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="mx-auto grid w-full max-w-7xl items-center gap-8 px-6 pb-20 sm:gap-12 lg:grid-cols-2 lg:px-8 lg:pb-0"
      >
        <div className="max-w-xl">
          <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2.5">
            {tags.map((tag, i) => (
              <span key={tag} className="flex items-center gap-2.5">
                {i > 0 && <span className="hidden font-mono text-[10px] text-white/15 sm:inline" aria-hidden>/</span>}
                <span className="landing-tag">{tag}</span>
              </span>
            ))}
          </motion.div>

          <motion.h1
            id="hero-heading"
            variants={fadeUp}
            className="landing-heading mt-6 text-[clamp(3rem,8vw,5.5rem)] text-foreground sm:mt-7"
          >
            WATCH
            <br />
            TOGETHER
          </motion.h1>

          <motion.p variants={fadeUp} className="landing-body mt-6 max-w-md sm:mt-7">
            A private screening room in your browser. Synced YouTube playback, live chat, and video calling — no signup, no login, instant rooms.
          </motion.p>

          <motion.div variants={fadeUp} className="mt-8 flex flex-col items-start gap-3 sm:mt-9 sm:flex-row sm:items-center">
            <CreateRoomButton />
            <button
              type="button"
              className="landing-btn-ghost"
              onClick={() => setShowJoin((v) => !v)}
              aria-expanded={showJoin}
              aria-controls="join-room-panel"
            >
              {showJoin ? "HIDE JOIN" : "JOIN ROOM"}
            </button>
          </motion.div>

          <AnimatePresence>
            {showJoin && <div id="join-room-panel"><JoinRoomPanel /></div>}
          </AnimatePresence>

          {serverError && (
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mt-3 rounded-xl border border-muted/30 bg-muted/10 px-4 py-2.5 font-mono text-[11px] font-semibold text-muted"
              role="alert"
            >
              Server offline — try again shortly
            </motion.p>
          )}

          <motion.div variants={fadeUp} className="mt-8 flex items-start gap-3 sm:mt-10">
            <div className="mt-1 h-9 w-px shrink-0 bg-gradient-to-b from-white/40 to-transparent" aria-hidden />
            <div>
              <p className="landing-section-label">PRIVACY FIRST</p>
              <p className="mt-1.5 font-mono text-[11px] font-medium leading-relaxed text-white/40">
                Ephemeral rooms · link-only access · all data deleted on exit
              </p>
            </div>
          </motion.div>
        </div>

        <div className="relative hidden lg:block" style={{ perspective: "1200px" }}>
          <ConnectionLines />
          <MockupParticipants />
          <BrowserMockup />
        </div>
      </motion.div>

      <div className="mx-auto mt-8 max-w-2xl px-6 lg:hidden">
        <BrowserMockup />
      </div>

      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-[#0c0c0e] to-transparent pointer-events-none" />
    </section>
  );
}
