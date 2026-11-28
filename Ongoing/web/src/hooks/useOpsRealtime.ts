"use client";

import { useEffect, useRef } from "react";
import { isSupabaseConfigured } from "@/lib/supabase-config";

type Tables = "sos_events" | "incidents" | "patrol_tasks" | "notices" | "infrastructure_reports";

/**
 * Subscribe to Postgres changes for ops tables. Calls `onChange` (debounced) so
 * boards can refetch via the Suraksha API. Falls back to polling when Supabase
 * anon client is not configured (demo HMAC sessions).
 */
export function useOpsRealtime(tables: Tables[], onChange: () => void, pollMs = 12_000) {
  const cb = useRef(onChange);
  cb.current = onChange;

  useEffect(() => {
    let cancelled = false;
    let channel: { unsubscribe: () => void } | null = null;
    let pollId: number | null = null;
    let debounceId: number | null = null;

    const fire = () => {
      if (debounceId != null) window.clearTimeout(debounceId);
      debounceId = window.setTimeout(() => {
        if (!cancelled) cb.current();
      }, 250);
    };

    async function start() {
      if (!isSupabaseConfigured()) {
        pollId = window.setInterval(fire, pollMs);
        return;
      }
      try {
        const { getSupabase } = await import("@/lib/supabase");
        const sb = await getSupabase();
        let ch = sb.channel(`ops-${tables.join("-")}-${Date.now()}`);
        for (const table of tables) {
          ch = ch.on(
            "postgres_changes",
            { event: "*", schema: "public", table },
            () => fire(),
          );
        }
        channel = await new Promise((resolve) => {
          ch.subscribe((status) => {
            if (status === "SUBSCRIBED") resolve(ch);
          });
          // Fallback poll even when subscribed (missed events / RLS filter)
          pollId = window.setInterval(fire, pollMs * 2);
        });
      } catch {
        pollId = window.setInterval(fire, pollMs);
      }
    }

    void start();
    return () => {
      cancelled = true;
      if (debounceId != null) window.clearTimeout(debounceId);
      if (pollId != null) window.clearInterval(pollId);
      channel?.unsubscribe();
    };
  }, [tables.join(","), pollMs]);
}
