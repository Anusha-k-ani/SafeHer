import { createSupabaseServer, supabaseConfigured } from "@/lib/supabase-server";

/** In-memory limiter for local / expo demos (and fallback when Postgres RPC is unavailable). */
const memory = new Map<string, number[]>();

/** Best-effort client IP (Vercel / proxies). Used for anonymous citizen rate limits. */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  const real = request.headers.get("x-real-ip")?.trim();
  const cf = request.headers.get("cf-connecting-ip")?.trim();
  const ip = forwarded || real || cf || "unknown";
  return ip.replace(/[^a-zA-Z0-9:._-]/g, "").slice(0, 64) || "unknown";
}

/** Citizen writes are capped per IP so anonymous mobile use cannot spam. */
export async function enforceCitizenIpLimit(
  request: Request,
  kind: "report" | "sos" | "light" | "guest",
  limit: number,
  windowSeconds = 3600,
): Promise<void> {
  const ip = clientIp(request);
  await enforceRateLimit(`${kind}:ip:${ip}`, limit, windowSeconds);
}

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
  // Isolated demo / E2E runs should not burn shared Supabase rate-limit rows.
  return (
    process.env.SURAKSHA_NOTIFY === "mock" ||
    process.env.SURAKSHA_RATE_LIMIT === "memory" ||
    process.env.SURAKSHA_DEMO_AUTH === "1" ||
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
