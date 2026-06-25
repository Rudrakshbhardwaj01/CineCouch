"use client";

import { useState } from "react";
import { useRoom } from "@/lib/room/room-context";
import { copyToClipboard, getRoomUrl } from "@/lib/utils";
import { useToast } from "@/lib/toast-context";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Input } from "@/components/ui/input";

type ShareModalProps = {
  open: boolean;
  onClose: () => void;
};

export function ShareModal({ open, onClose }: ShareModalProps) {
  const { roomId } = useRoom();
  const { toast } = useToast();
  const url = getRoomUrl(roomId);

  const handleCopy = async () => {
    const ok = await copyToClipboard(url);
    if (ok) toast("LINK COPIED", "success");
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: "CineCouch", url });
        return;
      } catch {
        // cancelled
      }
    }
    handleCopy();
  };

  return (
    <Modal open={open}>
      <div className="p-6">
        <h2 className="font-brutal text-2xl">INVITE</h2>
        <p className="label mt-2 text-muted">SEND THIS LINK. MAX 4 PEOPLE.</p>

        <div className="mt-6">
          <label className="label mb-2 block text-muted-faint">ROOM LINK</label>
          <Input value={url} readOnly onFocus={(e) => e.target.select()} />
        </div>

        <p className="label mt-3 text-muted-faint">ROOM ID: {roomId}</p>

        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button className="flex-1" onClick={handleCopy}>
            COPY LINK
          </Button>
          <Button variant="secondary" className="flex-1" onClick={handleNativeShare}>
            SHARE
          </Button>
        </div>

        <Button variant="ghost" className="mt-3 w-full" onClick={onClose}>
          CLOSE
        </Button>
      </div>
    </Modal>
  );
}

export function useShareModal() {
  const [open, setOpen] = useState(false);
  return {
    open,
    show: () => setOpen(true),
    close: () => setOpen(false),
    ShareModal: (props: Omit<ShareModalProps, "open" | "onClose">) => (
      <ShareModal open={open} onClose={() => setOpen(false)} {...props} />
    ),
  };
}
