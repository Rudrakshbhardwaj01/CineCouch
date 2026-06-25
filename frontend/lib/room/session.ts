const SESSION_PREFIX = "cinecouch:session:";

export type RoomSession = {
  sessionToken: string;
  participantId: string;
  displayName: string;
};

export function getRoomSession(roomId: string): RoomSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(`${SESSION_PREFIX}${roomId}`);
    if (!raw) return null;
    return JSON.parse(raw) as RoomSession;
  } catch {
    return null;
  }
}

export function setRoomSession(roomId: string, session: RoomSession): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(`${SESSION_PREFIX}${roomId}`, JSON.stringify(session));
}

export function clearRoomSession(roomId: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(`${SESSION_PREFIX}${roomId}`);
}
