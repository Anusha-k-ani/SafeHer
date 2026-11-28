"use client";

import { useEffect, useState } from "react";
import { useOpsRealtime } from "@/hooks/useOpsRealtime";

type Toast = { id: number; title: string; body: string };

/** Soundless ops toast when queues move (Realtime or poll). */
export function OpsToastHost() {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = window.setTimeout(() => setReady(true), 2500);
    return () => window.clearTimeout(t);
  }, []);

  useOpsRealtime(
    ["sos_events", "incidents", "patrol_tasks"],
    () => {
      if (!ready) return;
      const id = Date.now();
      setToasts((prev) =>
        [
          {
            id,
            title: "Ops update",
            body: "Queues refreshed — SOS, reports, or patrol tasks changed.",
          },
          ...prev,
        ].slice(0, 3),
      );
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    15_000,
  );

  if (!toasts.length) return null;

  return (
    <div className="pointer-events-none fixed bottom-4 right-4 z-[80] flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto rounded-2xl border border-teal-200/80 bg-[#0B1D33] px-4 py-3 text-white shadow-xl shadow-black/25 animate-[fadeIn_0.25s_ease]"
        >
          <p className="text-xs font-bold uppercase tracking-wide text-teal-300">{t.title}</p>
          <p className="mt-1 text-sm text-white/85">{t.body}</p>
        </div>
      ))}
    </div>
  );
}
