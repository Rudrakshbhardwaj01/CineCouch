"use client";

import { useRoom } from "@/lib/room/room-context";
import { copyToClipboard, getRoomUrl } from "@/lib/utils";
import { useToast } from "@/lib/toast-context";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/ui/logo";

type RoomHeaderProps = {
  onShare: () => void;
  onShowShortcuts: () => void;
  theater: boolean;
  onToggleTheater: () => void;
};

export function RoomHeader({
  onShare,
  onShowShortcuts,
  theater,
  onToggleTheater,
}: RoomHeaderProps) {
  const { roomId, room, connectionState, leaveRoom } = useRoom();
  const { toast } = useToast();

  const handleCopy = async () => {
    const ok = await copyToClipboard(getRoomUrl(roomId));
    if (ok) toast("LINK COPIED", "success");
  };

  const connectionLabel = {
    connected: "LIVE",
    connecting: "CONNECTING",
    reconnecting: "RECONNECTING",
    disconnected: "OFFLINE",
  }[connectionState];

  const connectionColor = {
    connected: "bg-foreground",
    connecting: "bg-muted animate-pulse-dot",
    reconnecting: "bg-muted animate-pulse-dot",
    disconnected: "bg-muted",
  }[connectionState];

  return (
    <header className="sticky top-0 z-40 border-b-2 border-white bg-black/90 px-4 py-3 sm:px-5">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4">
          <a href="/" className="transition-opacity hover:opacity-70">
            <Logo size="sm" />
          </a>
          <div className="hidden h-6 w-0.5 bg-white/30 sm:block" />
          <div className="flex items-center gap-2">
            <span className="label text-muted-faint">ROOM</span>
            <span className="tag-brutal font-mono text-foreground">{roomId}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="label hidden items-center gap-2 border-2 border-white/15 px-2.5 py-1 text-muted sm:flex">
            <span className={`h-2 w-2 ${connectionColor}`} />
            {connectionLabel}
            {room && (
              <span className="text-muted-faint">· {room.participants.length}/4</span>
            )}
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={onToggleTheater}
            className={theater ? "border-white bg-white/15 text-foreground" : ""}
            aria-pressed={theater}
          >
            {theater ? "EXIT" : "THEATER"}
          </Button>

          <Button variant="secondary" size="sm" onClick={onShare}>
            SHARE
          </Button>

          <Button variant="ghost" size="sm" onClick={handleCopy} className="hidden sm:inline-flex">
            COPY
          </Button>

          <Button variant="ghost" size="sm" onClick={onShowShortcuts} aria-label="Keyboard shortcuts">
            ?
          </Button>

          <Button variant="ghost" size="sm" onClick={leaveRoom}>
            LEAVE
          </Button>
        </div>
      </div>
    </header>
  );
}
