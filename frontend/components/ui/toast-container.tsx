"use client";

import { useToast } from "@/lib/toast-context";

export function ToastContainer() {
  const { toasts, dismiss } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div
      className="pointer-events-none fixed bottom-4 left-4 right-4 z-[100] flex flex-col gap-2 sm:left-auto sm:right-4 sm:max-w-sm"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto border-2 px-4 py-3 font-mono text-xs font-bold uppercase tracking-wide shadow-[4px_4px_0_rgba(0,0,0,0.5)] ${
            t.type === "success"
              ? "border-white bg-white text-black"
              : t.type === "error"
                ? "border-danger bg-danger/20 text-danger"
                : "glass-panel border-white/20 text-foreground"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <span>{t.message}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="shrink-0 opacity-60 hover:opacity-100"
              aria-label="Dismiss"
            >
              ×
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
