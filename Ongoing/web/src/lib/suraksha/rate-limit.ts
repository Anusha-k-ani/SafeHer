import { createSupabaseServer } from "@/lib/supabase-server";

/** Shared, atomic rate limiter backed by a Postgres RPC (works across Vercel instances). */
export async function enforceRateLimit(key: string, limit: number, windowSeconds: number): Promise<void> {
  const supabase = createSupabaseServer(undefined, true);
  const { data, error } = await supabase.rpc("consume_rate_limit", {
    p_key: key.slice(0, 200),
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) throw new Error(`Rate limiting is unavailable: ${error.message}`);
  if (data !== true) throw new Error("Too many requests. Please try again later.");
}
