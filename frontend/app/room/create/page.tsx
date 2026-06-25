"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createRoom } from "@/lib/api/rooms";
import { setRoomCreatorToken } from "@/lib/room/session";
import { RoomLoader } from "@/components/ui/room-loader";

export default function CreateRoomPage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    createRoom()
      .then(({ roomId, creatorToken }) => {
        if (cancelled) return;
        setRoomCreatorToken(roomId, creatorToken);
        router.replace(`/room/${roomId}`);
      })
      .catch(() => {
        if (!cancelled) router.replace("/?error=server");
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  return (
    <RoomLoader
      label="CREATING ROOM"
      steps={["ALLOCATING ROOM", "SETTING UP SYNC", "ALMOST THERE"]}
    />
  );
}
