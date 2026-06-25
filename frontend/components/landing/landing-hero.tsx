"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { fetchRoom } from "@/lib/api/rooms";
import { parseRoomIdFromInput } from "@/lib/room/parse-room-id";
import { Logo } from "@/components/ui/logo";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export function CreateRoomButton() {
  const router = useRouter();

  return (
    <button type="button" className="hero-cta" onClick={() => router.push("/room/create")}>
      CREATE ROOM
    </button>
  );
}

export function JoinRoomPanel() {
  const router = useRouter();
  const [input, setInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const roomId = parseRoomIdFromInput(input);
    if (!roomId) {
      setError("ENTER A VALID ROOM LINK OR ROOM ID");
      return;
    }

    setChecking(true);
    try {
      const room = await fetchRoom(roomId);
      if (!room) {
        setError("ROOM NOT FOUND OR EXPIRED");
        return;
      }
      router.push(`/room/${roomId}`);
    } catch {
      setError("COULD NOT REACH SERVER");
    } finally {
      setChecking(false);
    }
  };

  return (
    <form onSubmit={handleJoin} className="hero-glass w-full max-w-md p-5 sm:p-6">
      <p className="label text-muted">JOIN EXISTING ROOM</p>
      <p className="mt-2 font-mono text-[11px] font-medium tracking-[0.06em] text-muted-faint">
        Paste a room link or room id
      </p>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="ROOM LINK OR ID"
          aria-label="Room link or room id"
          className="flex-1 border-white/12 bg-black/40"
          disabled={checking}
        />
        <Button type="submit" variant="secondary" className="shrink-0" disabled={checking || !input.trim()}>
          {checking ? "..." : "JOIN"}
        </Button>
      </div>
      {error && (
        <p className="mt-3 border border-danger/30 bg-danger/10 px-3 py-2 font-mono text-[11px] font-semibold text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

export function LandingHero() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const serverError = searchParams.get("error") === "server";
  const [showJoin, setShowJoin] = useState(false);

  useEffect(() => {
    router.prefetch("/room/create");
  }, [router]);

  return (
    <div className="relative flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-white/10 px-8 py-6 sm:px-12 sm:py-7">
        <Logo size="md" variant="hero" />
        <div className="hidden text-right sm:block">
          <p className="label text-muted-faint">EARLY ACCESS</p>
          <p className="mt-1 font-mono text-[10px] font-semibold tracking-[0.12em] text-muted">
            v0.1
          </p>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center px-8 py-16 sm:px-12 sm:py-24">
        <div className="max-w-2xl">
          <div
            className="animate-fade-up flex flex-wrap items-center gap-x-3 gap-y-2"
            style={{ animationDelay: "0.05s" }}
          >
            {["SYNCED YOUTUBE", "LIVE CHAT", "4 MAX"].map((tag, i) => (
              <span key={tag} className="flex items-center gap-3">
                {i > 0 && (
                  <span className="hidden font-mono text-[10px] text-white/20 sm:inline" aria-hidden>
                    /
                  </span>
                )}
                <span className="hero-tag">{tag}</span>
              </span>
            ))}
          </div>

          <h1
            className="font-brutal animate-fade-up mt-6 text-[clamp(3.75rem,13.5vw,8rem)] leading-[0.86] tracking-[-0.03em] text-foreground sm:mt-7"
            style={{ animationDelay: "0.12s" }}
          >
            WATCH
            <br />
            TOGETHER
          </h1>

          <div className="animate-fade-up mt-10 sm:mt-12" style={{ animationDelay: "0.2s" }}>
            <div className="hero-rule" />
          </div>

          <div
            className="animate-fade-up hero-glass mt-10 max-w-md px-6 py-6 sm:mt-12 sm:px-7 sm:py-7"
            style={{ animationDelay: "0.28s" }}
          >
            <ul className="space-y-4">
              {[
                { line: "NO SIGNUP.", emphasis: true },
                { line: "SHARE A LINK.", emphasis: false },
                { line: "EVERYONE CONTROLS PLAYBACK.", emphasis: false },
              ].map((item) => (
                <li
                  key={item.line}
                  className="flex items-baseline gap-4 border-b border-white/[0.06] pb-4 last:border-0 last:pb-0"
                >
                  <span className="font-mono text-[10px] font-semibold tracking-[0.2em] text-white/25">
                    —
                  </span>
                  <p
                    className={
                      item.emphasis
                        ? "font-brutal text-[clamp(0.95rem,2vw,1.15rem)] tracking-[0.01em] text-foreground"
                        : "font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-foreground/65"
                    }
                  >
                    {item.line}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="animate-fade-up mt-12 flex flex-col items-start gap-4 sm:mt-14"
            style={{ animationDelay: "0.38s" }}
          >
            <div className="flex flex-wrap gap-3">
              <CreateRoomButton />
              <button
                type="button"
                className="inline-flex items-center border border-white/25 bg-black/40 px-8 py-[1.05rem] font-brutal text-[0.8rem] tracking-[0.06em] text-foreground transition-colors hover:border-white/50 hover:bg-white/5"
                onClick={() => setShowJoin((v) => !v)}
              >
                {showJoin ? "HIDE JOIN" : "JOIN ROOM"}
              </button>
            </div>

            {showJoin && (
              <div className="w-full animate-fade-up">
                <JoinRoomPanel />
              </div>
            )}

            {serverError && (
              <p className="border border-danger/30 bg-danger/10 px-4 py-2.5 font-mono text-[11px] font-semibold tracking-wide text-danger">
                SERVER OFFLINE — TRY AGAIN SHORTLY
              </p>
            )}
          </div>

          <div className="animate-fade-up hero-privacy mt-10 sm:mt-12" style={{ animationDelay: "0.48s" }}>
            <div className="hero-privacy-mark" aria-hidden />
            <div>
              <p className="label text-muted">PRIVACY</p>
              <p className="mt-2 font-mono text-[11px] font-medium leading-relaxed tracking-[0.06em] text-foreground/55">
                Ephemeral rooms · link-only access · all data deleted on exit
              </p>
            </div>
          </div>
        </div>

        <div
          className="animate-fade-up mt-28 max-w-2xl border-t border-white/10 pt-14 sm:mt-32 sm:pt-16"
          style={{ animationDelay: "0.55s" }}
        >
          <p className="label mb-8 text-muted">HOW IT WORKS</p>
          <div className="grid gap-px border border-white/10 bg-white/10 sm:grid-cols-3">
            {[
              { num: "01", title: "CREATE", body: "New room. You become host." },
              { num: "02", title: "INVITE", body: "Copy link. 3 friends max." },
              { num: "03", title: "SYNC", body: "Play. Pause. Seek. Together." },
            ].map((step) => (
              <div key={step.num} className="hero-glass p-6 sm:p-7">
                <span className="font-brutal text-4xl text-white/12">{step.num}</span>
                <h3 className="font-brutal mt-5 text-xl tracking-[0.01em] text-foreground">
                  {step.title}
                </h3>
                <p className="mt-3 font-mono text-[11px] font-medium tracking-[0.08em] text-muted">
                  {step.body}
                </p>
              </div>
            ))}
          </div>

          <div className="hero-glass mt-10 p-6 sm:p-8">
            <p className="label text-muted">IN THE ROOM</p>
            <ul className="mt-6 grid gap-px bg-white/[0.06] sm:grid-cols-2">
              {[
                "Live synced playback",
                "Real-time chat + reactions",
                "Theater mode [T]",
                "Keyboard shortcuts [?]",
                "Share modal [S]",
                "Clipboard paste for URLs",
              ].map((feat) => (
                <li
                  key={feat}
                  className="bg-[#08080a]/60 px-4 py-3.5 font-mono text-[11px] font-medium tracking-[0.06em] text-foreground/75"
                >
                  {feat}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
