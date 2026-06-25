"use client";

import { useRoom } from "@/lib/room/room-context";

export function ConnectionBanner() {
  const { connectionState } = useRoom();

  if (connectionState === "connected") return null;

  const message = {
    connecting: "CONNECTING TO ROOM…",
    reconnecting: "CONNECTION LOST — RECONNECTING…",
    disconnected: "DISCONNECTED — CHECK YOUR NETWORK",
  }[connectionState];

  const style =
    connectionState === "disconnected"
      ? "bg-danger/20 border-danger text-danger"
      : "bg-black/80 border-white/30 text-foreground";

  return (
    <div
      className={`border-b-2 px-4 py-2 text-center font-mono text-xs font-bold uppercase tracking-wider ${style}`}
      role="status"
    >
      {message}
    </div>
  );
}
