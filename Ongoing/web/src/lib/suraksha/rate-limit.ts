import { createSupabaseServer, supabaseConfigured } from "@/lib/supabase-server";

/** In-memory limiter for local / expo demos (and fallback when Postgres RPC is unavailable). */
const memory = new Map<string, number[]>();

function memoryAllow(key: string, limit: number, windowSeconds: number): boolean {
  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const recent = (memory.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= limit) {
    memory.set(key, recent);
    return false;
  }
  recent.push(now);
  memory.set(key, recent);
  return true;
}

function useMemoryOnly(): boolean {
  // Isolated demo runs should not burn shared Supabase rate-limit rows.
  return (
    process.env.SURAKSHA_NOTIFY === "mock" ||
    process.env.SURAKSHA_RATE_LIMIT === "memory" ||
    Boolean(process.env.SURAKSHA_STORE)
  );
}

/** Prefer shared Postgres RPC in production; memory for local demo stores. */
export async function enforceRateLimit(key: string, limit: number, windowSeconds: number): Promise<void> {
  const safeKey = key.slice(0, 200);
  if (!useMemoryOnly() && supabaseConfigured()) {
    try {
      const supabase = createSupabaseServer(undefined, true);
      const { data, error } = await supabase.rpc("consume_rate_limit", {
        p_key: safeKey,
        p_limit: limit,
        p_window_seconds: windowSeconds,
      });
      if (!error) {
        if (data !== true) throw new Error("Too many requests. Please try again later.");
        return;
      }
    } catch (error) {
      if (error instanceof Error && /too many requests/i.test(error.message)) throw error;
      // Fall through to memory limiter for offline / misconfigured demos.
    }
  }
  if (!memoryAllow(safeKey, limit, windowSeconds)) {
    throw new Error("Too many requests. Please try again later.");
  }
}
