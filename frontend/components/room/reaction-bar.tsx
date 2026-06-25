"use client";

import { useRoom } from "@/lib/room/room-context";

const REACTIONS = ["🔥", "😂", "❤️", "👏", "😮", "💀"];

export function ReactionBar() {
  const { sendReaction } = useRoom();

  return (
    <div className="flex flex-wrap gap-1.5 border-t-2 border-white/15 bg-black/40 px-4 py-2.5">
      {REACTIONS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => sendReaction(emoji)}
          className="flex h-9 w-9 items-center justify-center border-2 border-white/15 bg-black/60 text-base transition-colors hover:border-white hover:bg-white/10"
          aria-label={`React with ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}

export function ReactionOverlay() {
  const { reactions } = useRoom();

  return (
    <div className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      {reactions.map((r) => (
        <div
          key={r.id}
          className="absolute bottom-24 animate-[float-up_2s_ease-out_forwards] font-mono text-sm font-bold"
          style={{ left: `${r.x}%` }}
        >
          <span className="text-2xl">{r.emoji}</span>
          <span className="ml-1 border border-white/20 bg-black/80 px-1 text-[10px] uppercase text-white/80">
            {r.displayName}
          </span>
        </div>
      ))}
    </div>
  );
}
