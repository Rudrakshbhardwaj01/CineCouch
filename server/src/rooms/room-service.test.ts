import { describe, expect, it, beforeEach } from "vitest";
import { InMemoryRoomStore } from "./room-store";
import { RoomService } from "./room-service";
import { transferHost } from "./room-helpers";
import { createEmptyRoom } from "./room-helpers";
import type { Participant } from "@cinecouch/shared";

describe("RoomService", () => {
  let service: RoomService;

  beforeEach(() => {
    service = new RoomService(new InMemoryRoomStore());
  });

  it("creates a room with secure id and creator token", () => {
    const { room, creatorToken } = service.createRoom();
    expect(room.roomId).toHaveLength(12);
    expect(room.participants).toHaveLength(0);
    expect(creatorToken).toHaveLength(32);
    expect(room.creatorToken).toBe(creatorToken);
  });

  it("makes only the room creator host when they join with creator token", () => {
    const { room, creatorToken } = service.createRoom();

    const creator = service.joinRoom(room.roomId, "Alice", "socket-1", undefined, creatorToken);
    if ("code" in creator) throw new Error(creator.message);
    expect(creator.participant.isHost).toBe(true);

    const joiner = service.joinRoom(room.roomId, "Bob", "socket-2");
    if ("code" in joiner) throw new Error(joiner.message);
    expect(joiner.participant.isHost).toBe(false);
  });

  it("does not make a link visitor host even if they join first", () => {
    const { room } = service.createRoom();

    const earlyJoiner = service.joinRoom(room.roomId, "Bob", "socket-1");
    if ("code" in earlyJoiner) throw new Error(earlyJoiner.message);
    expect(earlyJoiner.participant.isHost).toBe(false);
  });

  it("joins up to max participants", () => {
    const { room, creatorToken } = service.createRoom();
    service.joinRoom(room.roomId, "Host", "socket-0", undefined, creatorToken);

    for (let i = 1; i < 4; i++) {
      const result = service.joinRoom(room.roomId, `User${i}`, `socket-${i}`);
      if ("code" in result) throw new Error(result.message);
    }

    const fifth = service.joinRoom(room.roomId, "User5", "socket-5");
    expect("code" in fifth && fifth.code).toBe("ROOM_FULL");
  });

  it("reconnects with session token", () => {
    const { room, creatorToken } = service.createRoom();
    const joined = service.joinRoom(room.roomId, "Alice", "socket-1", undefined, creatorToken);
    if ("code" in joined) throw new Error(joined.message);

    const reconnected = service.reconnectRoom(
      room.roomId,
      joined.sessionToken,
      "socket-2"
    );
    if ("code" in reconnected) throw new Error(reconnected.message);

    expect(reconnected.participant.participantId).toBe(joined.participant.participantId);
    expect(reconnected.participant.socketId).toBe("socket-2");
    expect(reconnected.participant.isHost).toBe(true);
  });
});

describe("transferHost", () => {
  it("transfers to oldest connected participant", () => {
    const room = createEmptyRoom("test");
    const now = Date.now();

    const makeParticipant = (id: string, joinedAt: number, connected: boolean): Participant => ({
      participantId: id,
      sessionToken: `token-${id}`,
      displayName: id,
      avatarSeed: id,
      joinedAt,
      isHost: id === "a",
      connected,
      lastSeenAt: now,
    });

    room.participants = [
      makeParticipant("a", 100, false),
      makeParticipant("b", 200, true),
      makeParticipant("c", 300, true),
    ];
    room.hostParticipantId = "a";

    const newHost = transferHost(room);
    expect(newHost).toBe("b");
    expect(room.participants.find((p) => p.participantId === "b")?.isHost).toBe(true);
  });
});
