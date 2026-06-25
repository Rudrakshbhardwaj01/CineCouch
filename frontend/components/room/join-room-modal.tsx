"use client";

import { useState } from "react";
import { MAX_DISPLAY_NAME_LENGTH } from "@cinecouch/shared";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/ui/logo";
import { Modal } from "@/components/ui/modal";

type JoinRoomModalProps = {
  open: boolean;
  onJoin: (displayName: string) => Promise<void>;
  error?: string | null;
  loading?: boolean;
  mode?: "create" | "join";
};

export function JoinRoomModal({
  open,
  onJoin,
  error,
  loading,
  mode = "join",
}: JoinRoomModalProps) {
  const [name, setName] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || loading) return;
    await onJoin(name.trim());
  };

  const previewSeed = name.trim().toLowerCase().replace(/\s+/g, "-") || "guest";

  return (
    <Modal open={open}>
      <div className="p-8">
        <div className="mb-8 border-b-2 border-white/15 pb-8 text-center">
          <Logo size="sm" className="mx-auto mb-6 justify-center" />
          <h2 className="font-brutal text-4xl">{mode === "create" ? "ENTER ROOM" : "JOIN ROOM"}</h2>
          <p className="mt-4 font-brutal text-sm text-muted">
            {mode === "create"
              ? "YOU CREATED THIS ROOM — ENTER YOUR NAME TO START"
              : "ENTER YOUR NAME TO JOIN THIS ROOM"}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col items-center gap-5">
          <div className="border-2 border-white/20 bg-black/50 p-3">
            <Avatar seed={previewSeed} name={name || "Guest"} size="lg" />
          </div>

          <div className="w-full">
            <label htmlFor="displayName" className="label mb-2 block text-muted">
              DISPLAY NAME
            </label>
            <Input
              id="displayName"
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, MAX_DISPLAY_NAME_LENGTH))}
              placeholder="YOUR NAME"
              autoFocus
              maxLength={MAX_DISPLAY_NAME_LENGTH}
              className="border-white/20 bg-black/60"
              aria-describedby={error ? "join-error" : undefined}
            />
          </div>

          {error && (
            <p
              id="join-error"
              className="w-full border-2 border-danger/40 bg-danger/10 px-3 py-2 font-mono text-xs font-bold text-danger"
              role="alert"
            >
              {error}
            </p>
          )}

          <Button type="submit" className="w-full" size="lg" disabled={!name.trim() || loading}>
            {loading ? "..." : mode === "create" ? "START ROOM" : "JOIN ROOM"}
          </Button>
        </form>
      </div>
    </Modal>
  );
}
