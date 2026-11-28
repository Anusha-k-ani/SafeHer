import { useEffect, useRef } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "./supabase";

export type RealtimeTableSpec = {
  table: string;
  filter?: string;
};

export function subscribePostgresChanges(specs: RealtimeTableSpec[], onChange: () => void): () => void {
  if (!isSupabaseConfigured()) return () => {};

  const channels: RealtimeChannel[] = [];

  for (const spec of specs) {
    const channel = supabase.channel(`mobile-rt:${spec.table}:${spec.filter ?? "all"}`);
    channel.on(
      "postgres_changes",
      {
        event: "*",
        schema: "public",
        table: spec.table,
        ...(spec.filter ? { filter: spec.filter } : {}),
      },
      () => onChange(),
    );
    channel.subscribe();
    channels.push(channel);
  }

  return () => {
    for (const channel of channels) {
      void supabase.removeChannel(channel);
    }
  };
}

/** Realtime postgres_changes when Supabase is configured; otherwise interval polling. */
export function useRealtimeOrPoll(specs: RealtimeTableSpec[], onRefresh: () => void, pollMs = 25_000) {
  const refreshRef = useRef(onRefresh);
  refreshRef.current = onRefresh;
  const specKey = specs.map((s) => `${s.table}|${s.filter ?? ""}`).join(";");

  useEffect(() => {
    const tick = () => refreshRef.current();
    let poll: ReturnType<typeof setInterval> | null = null;
    let unsubRealtime: (() => void) | null = null;

    if (isSupabaseConfigured()) {
      unsubRealtime = subscribePostgresChanges(specs, tick);
    } else {
      poll = setInterval(tick, pollMs);
    }

    return () => {
      if (poll) clearInterval(poll);
      unsubRealtime?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- specKey encodes specs
  }, [specKey, pollMs]);
}

export function citizenRealtimeSpecs(userId: string): RealtimeTableSpec[] {
  return [
    { table: "notices", filter: `user_id=eq.${userId}` },
    { table: "incidents", filter: `owner_id=eq.${userId}` },
    { table: "infrastructure_reports", filter: `owner_id=eq.${userId}` },
  ];
}

export function patrolRealtimeSpecs(): RealtimeTableSpec[] {
  return [{ table: "patrol_tasks" }];
}