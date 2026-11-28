import { createHmac, timingSafeEqual } from "crypto";
import { createSupabaseServer, supabaseConfigured } from "@/lib/supabase-server";
import { applyLocalSessionOverrides, resolveDemoUser } from "./accounts";
import { DEMO_USERS, type Role } from "./domain";

export const SESSION_COOKIE = "sb-access-token";
export const REFRESH_COOKIE = "sb-refresh-token";
const LOCAL_PREFIX = "local.";
const ROLES: Role[] = ["public", "supervisor", "reviewer", "patrol", "municipal", "admin"];

export type Session = { id: string; name: string; role: Role; username: string; accessToken: string };

function secret(): string {
  return process.env.SURAKSHA_SECRET?.trim() || process.env.ADMIN_PASSWORD?.trim() || "suraksha-local-demo";
}

function sign(body: string): string {
  return createHmac("sha256", secret()).update(body).digest("base64url");
}

/** HMAC session for local demo accounts when Supabase is not configured. */
export function issueLocalSession(user: { id: string; name: string; role: Role; username: string }): string {
  const payload = { id: user.id, name: user.name, role: user.role, username: user.username, exp: Date.now() + 12 * 60 * 60 * 1000 };
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${LOCAL_PREFIX}${body}.${sign(body)}`;
}

function sessionFromLocalToken(value: string): Session | null {
  if (!value.startsWith(LOCAL_PREFIX)) return null;
  const token = value.slice(LOCAL_PREFIX.length);
  if (!token.includes(".")) return null;
  const [body, mac] = token.split(".");
  const expected = sign(body);
  const a = Buffer.from(mac);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(body, "base64url").toString()) as {
      id: string; name: string; role: Role; username: string; exp: number;
    };
    if (!session.exp || session.exp < Date.now() || !ROLES.includes(session.role)) return null;
    return applyLocalSessionOverrides({
      id: session.id,
      name: session.name,
      role: session.role,
      username: session.username,
      accessToken: value,
    });
  } catch {
    return null;
  }
}

export function authenticateLocal(usernameOrEmail: string, password: string) {
  const key = usernameOrEmail.trim().toLowerCase();
  const user = DEMO_USERS.find((u) => u.username === key || `${u.username}@local.test` === key);
  if (!user || user.password !== password) return null;
  return resolveDemoUser(user);
}

export function tokensFromRequest(request: Request): { accessToken: string | null; refreshToken: string | null } {
  const auth = request.headers.get("authorization") || "";
  const bearer = auth.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() || null;
  const cookies = new Map((request.headers.get("cookie") || "").split(";").map((item) => {
    const [key, ...rest] = item.trim().split("=");
    try { return [key, decodeURIComponent(rest.join("="))]; } catch { return [key, ""]; }
  }));
  return {
    accessToken: bearer || cookies.get(SESSION_COOKIE) || null,
    refreshToken: cookies.get(REFRESH_COOKIE) || request.headers.get("x-refresh-token") || null,
  };
}

export async function sessionFromTokens(accessToken: string | null | undefined): Promise<Session | null> {
  if (!accessToken) return null;
  // Always accept valid HMAC local sessions (anonymous guests + demo accounts).
  // Demo *password* login stays gated separately; forged tokens still fail the MAC check.
  const local = sessionFromLocalToken(accessToken);
  if (local) return local;
  if (!supabaseConfigured()) return null;
  const client = createSupabaseServer(accessToken);
  const { data: { user }, error } = await client.auth.getUser(accessToken);
  if (error || !user) return null;
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("display_name, role, username").eq("id", user.id).single();
  if (profileError || !profile || !ROLES.includes(profile.role as Role)) return null;
  return {
    id: user.id,
    name: profile.display_name || user.user_metadata?.display_name || user.email || "User",
    role: profile.role as Role,
    username: profile.username || user.email || user.id,
    accessToken,
  };
}

export async function sessionFromRequest(request: Request): Promise<Session | null> {
  const { accessToken } = tokensFromRequest(request);
  return sessionFromTokens(accessToken);
}
