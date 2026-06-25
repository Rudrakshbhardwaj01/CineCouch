"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { PublicRoom, RoomError } from "@cinecouch/shared";
import { fetchRoom } from "@/lib/api/rooms";
import {
  clearRoomSession,
  clearRoomCreatorToken,
  getRoomCreatorToken,
  getRoomSession,
  setRoomSession,
} from "@/lib/room/session";
import {
  disconnectSocket,
  getConnectionState,
  getSocket,
  type ConnectionState,
} from "@/lib/socket/client";
import { useToast } from "@/lib/toast-context";
import { useRouter } from "next/navigation";

export type FloatingReaction = {
  id: string;
  emoji: string;
  displayName: string;
  x: number;
};

type RoomContextValue = {
  roomId: string;
  room: PublicRoom | null;
  participantId: string | null;
  joined: boolean;
  joining: boolean;
  loading: boolean;
  error: string | null;
  roomError: RoomError | null;
  connectionState: ConnectionState;
  reactions: FloatingReaction[];
  join: (displayName: string) => Promise<void>;
  isRoomCreator: boolean;
  leaveRoom: () => void;
  setVideo: (url: string) => Promise<void>;
  play: (positionSeconds: number) => void;
  pause: (positionSeconds: number) => void;
  seek: (positionSeconds: number) => void;
  sendChat: (text: string) => Promise<void>;
  sendReaction: (emoji: string) => void;
};

const RoomContext = createContext<RoomContextValue | null>(null);

type RoomProviderProps = {
  roomId: string;
  children: ReactNode;
};

export function RoomProvider({ roomId, children }: RoomProviderProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [room, setRoom] = useState<PublicRoom | null>(null);
  const [participantId, setParticipantId] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [roomError, setRoomError] = useState<RoomError | null>(null);
  const [connectionState, setConnectionState] = useState<ConnectionState>("disconnected");
  const [reactions, setReactions] = useState<FloatingReaction[]>([]);
  const [isRoomCreator, setIsRoomCreator] = useState(false);
  const sessionTokenRef = useRef<string | null>(null);
  const participantIdRef = useRef<string | null>(null);

  useEffect(() => {
    participantIdRef.current = participantId;
  }, [participantId]);

  const socket = useMemo(() => getSocket(), []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      setLoading(true);
      try {
        const existing = await fetchRoom(roomId);
        if (!mounted) return;

        if (!existing) {
          setRoomError({
            code: "ROOM_NOT_FOUND",
            message: "This room does not exist or has expired.",
          });
          setLoading(false);
          return;
        }

        setRoom(existing);

        const session = getRoomSession(roomId);
        if (session) {
          sessionTokenRef.current = session.sessionToken;
          setParticipantId(session.participantId);
        }

        setIsRoomCreator(!!getRoomCreatorToken(roomId));
      } catch {
        if (mounted) setError("Failed to load room");
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();
    return () => {
      mounted = false;
    };
  }, [roomId]);

  useEffect(() => {
    const onConnect = () => setConnectionState("connected");
    const onDisconnect = () => setConnectionState("disconnected");
    const onReconnectAttempt = () => setConnectionState("reconnecting");

    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.io.on("reconnect_attempt", onReconnectAttempt);

    if (!socket.connected) {
      setConnectionState("connecting");
      socket.connect();
    } else {
      setConnectionState("connected");
    }

    return () => {
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.io.off("reconnect_attempt", onReconnectAttempt);
    };
  }, [socket]);

  useEffect(() => {
    const onState = (state: PublicRoom) => setRoom(state);
    const onPlaybackUpdated = ({ room: updated }: { room: PublicRoom }) => setRoom(updated);
    const onVideoChanged = ({ room: updated }: { room: PublicRoom }) => {
      setRoom(updated);
      toast("NEW VIDEO LOADED", "info");
    };
    const onParticipantJoined = ({
      participant,
      room: updated,
    }: {
      participant?: { participantId: string; displayName: string };
      room: PublicRoom;
    }) => {
      setRoom(updated);
      if (participant && participant.participantId !== participantIdRef.current) {
        toast(`${participant.displayName.toUpperCase()} JOINED`, "info");
      }
    };
    const onParticipantLeft = ({
      participantId: leftId,
      displayName,
      room: updated,
    }: {
      participantId: string;
      displayName?: string;
      room: PublicRoom;
    }) => {
      setRoom(updated);
      if (leftId !== participantIdRef.current) {
        toast(`${(displayName ?? "SOMEONE").toUpperCase()} LEFT`, "info");
      }
    };
    const onHostChanged = ({
      hostParticipantId,
      room: updated,
    }: {
      hostParticipantId: string | null;
      room: PublicRoom;
    }) => {
      setRoom(updated);
      const newHost = updated.participants.find((p) => p.participantId === hostParticipantId);
      if (newHost) {
        toast(`${newHost.displayName.toUpperCase()} IS NOW HOST`, "info");
      }
    };
    const onChatMessage = ({ room: updated }: { room: PublicRoom }) => setRoom(updated);
    const onReaction = ({
      emoji,
      displayName,
    }: {
      emoji: string;
      displayName: string;
      participantId: string;
      timestamp: number;
    }) => {
      const id = `${Date.now()}-${Math.random()}`;
      const x = 20 + Math.random() * 60;
      setReactions((prev) => [...prev.slice(-8), { id, emoji, displayName, x }]);
      setTimeout(() => {
        setReactions((prev) => prev.filter((r) => r.id !== id));
      }, 2000);
    };
    const onRoomError = (err: RoomError) => {
      setRoomError(err);
      toast(err.message.toUpperCase(), "error");
    };
    const onRoomExpired = (err: RoomError) => {
      setRoomError(err);
      clearRoomSession(roomId);
      toast("ROOM EXPIRED", "error");
    };

    socket.on("room:state", onState);
    socket.on("playback:updated", onPlaybackUpdated);
    socket.on("playback:video-changed", onVideoChanged);
    socket.on("room:participant-joined", onParticipantJoined);
    socket.on("room:participant-left", onParticipantLeft);
    socket.on("room:host-changed", onHostChanged);
    socket.on("chat:message", onChatMessage);
    socket.on("reaction:received", onReaction);
    socket.on("room:error", onRoomError);
    socket.on("room:expired", onRoomExpired);

    return () => {
      socket.off("room:state", onState);
      socket.off("playback:updated", onPlaybackUpdated);
      socket.off("playback:video-changed", onVideoChanged);
      socket.off("room:participant-joined", onParticipantJoined);
      socket.off("room:participant-left", onParticipantLeft);
      socket.off("room:host-changed", onHostChanged);
      socket.off("chat:message", onChatMessage);
      socket.off("reaction:received", onReaction);
      socket.off("room:error", onRoomError);
      socket.off("room:expired", onRoomExpired);
    };
  }, [socket, roomId, toast]);

  useEffect(() => {
    if (loading || roomError || joined) return;

    const session = getRoomSession(roomId);
    if (!session?.sessionToken) return;

    let cancelled = false;

    socket.emit(
      "room:reconnect",
      { roomId, sessionToken: session.sessionToken },
      (response: {
        ok: boolean;
        error?: RoomError;
        participantId?: string;
        room?: PublicRoom;
      }) => {
        if (cancelled) return;

        if (response.ok && response.room && response.participantId) {
          sessionTokenRef.current = session.sessionToken;
          setParticipantId(response.participantId);
          setRoom(response.room);
          setJoined(true);
        } else if (response.error?.code === "UNAUTHORIZED") {
          clearRoomSession(roomId);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [loading, roomError, joined, roomId, socket]);

  const join = useCallback(
    async (displayName: string) => {
      setJoining(true);
      setError(null);
      setRoomError(null);

      const session = getRoomSession(roomId);
      const creatorToken = getRoomCreatorToken(roomId) ?? undefined;

      return new Promise<void>((resolve, reject) => {
        socket.emit(
          "room:join",
          {
            roomId,
            displayName,
            sessionToken: session?.sessionToken,
            creatorToken,
          },
          (response: {
            ok: boolean;
            error?: RoomError;
            sessionToken?: string;
            participantId?: string;
            room?: PublicRoom;
          }) => {
            setJoining(false);

            if (!response.ok || !response.room || !response.sessionToken || !response.participantId) {
              const msg = response.error?.message ?? "Failed to join room";
              setRoomError(response.error ?? { code: "INVALID_PAYLOAD", message: msg });
              setError(msg);
              reject(new Error(msg));
              return;
            }

            sessionTokenRef.current = response.sessionToken;
            setRoomSession(roomId, {
              sessionToken: response.sessionToken,
              participantId: response.participantId,
              displayName,
            });
            setParticipantId(response.participantId);
            setRoom(response.room);
            setJoined(true);
            clearRoomCreatorToken(roomId);
            setIsRoomCreator(false);
            toast("YOU JOINED THE ROOM", "success");
            resolve();
          }
        );
      });
    },
    [roomId, socket, toast]
  );

  const leaveRoom = useCallback(() => {
    if (joined) socket.emit("room:leave", { roomId });
    clearRoomSession(roomId);
    clearRoomCreatorToken(roomId);
    disconnectSocket();
    router.push("/");
  }, [joined, roomId, router, socket]);

  const setVideo = useCallback(
    (url: string) =>
      new Promise<void>((resolve, reject) => {
        socket.emit("playback:set-video", { roomId, url }, (response: { ok: boolean; error?: RoomError }) => {
          if (!response.ok) {
            const msg = response.error?.message ?? "Failed to set video";
            setError(msg);
            toast(msg.toUpperCase(), "error");
            reject(new Error(msg));
            return;
          }
          resolve();
        });
      }),
    [roomId, socket, toast]
  );

  const play = useCallback(
    (positionSeconds: number) => {
      socket.emit("playback:play", { roomId, positionSeconds });
    },
    [roomId, socket]
  );

  const pause = useCallback(
    (positionSeconds: number) => {
      socket.emit("playback:pause", { roomId, positionSeconds });
    },
    [roomId, socket]
  );

  const seek = useCallback(
    (positionSeconds: number) => {
      socket.emit("playback:seek", { roomId, positionSeconds });
    },
    [roomId, socket]
  );

  const sendChat = useCallback(
    (text: string) =>
      new Promise<void>((resolve, reject) => {
        socket.emit("chat:send", { roomId, text }, (response: { ok: boolean; error?: RoomError }) => {
          if (!response.ok) {
            const msg = response.error?.message ?? "Failed to send message";
            setError(msg);
            reject(new Error(msg));
            return;
          }
          resolve();
        });
      }),
    [roomId, socket]
  );

  const sendReaction = useCallback(
    (emoji: string) => {
      socket.emit("reaction:send", { roomId, emoji });
    },
    [roomId, socket]
  );

  const value = useMemo(
    () => ({
      roomId,
      room,
      participantId,
      joined,
      joining,
      loading,
      error,
      roomError,
      connectionState: socket.connected ? getConnectionState(socket) : connectionState,
      reactions,
      isRoomCreator,
      join,
      leaveRoom,
      setVideo,
      play,
      pause,
      seek,
      sendChat,
      sendReaction,
    }),
    [
      roomId,
      room,
      participantId,
      joined,
      joining,
      loading,
      error,
      roomError,
      connectionState,
      reactions,
      isRoomCreator,
      socket,
      join,
      leaveRoom,
      setVideo,
      play,
      pause,
      seek,
      sendChat,
      sendReaction,
    ]
  );

  return <RoomContext.Provider value={value}>{children}</RoomContext.Provider>;
}

export function useRoom(): RoomContextValue {
  const ctx = useContext(RoomContext);
  if (!ctx) throw new Error("useRoom must be used within RoomProvider");
  return ctx;
}
