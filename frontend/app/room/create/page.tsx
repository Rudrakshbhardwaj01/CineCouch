"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { createRoom } from "@/lib/api/rooms";
import { RoomLoader } from "@/components/ui/room-loader";

export default function CreateRoomPage() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;

    createRoom()
      .then(({ roomId }) => {
        if (!cancelled) router.replace(`/room/${roomId}`);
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
      label="OPENING ROOM"
      steps={["CREATING ROOM", "SETTING UP SYNC", "ALMOST THERE"]}
    />
  );
}
