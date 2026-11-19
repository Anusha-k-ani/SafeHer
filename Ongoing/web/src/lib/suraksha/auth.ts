import { createSupabaseServer, supabaseConfigured } from "@/lib/supabase-server";
import type { Role } from "./domain";

export const SESSION_COOKIE = "sb-access-token";
export const REFRESH_COOKIE = "sb-refresh-token";
const ROLES: Role[] = ["public", "supervisor", "reviewer", "patrol", "municipal", "admin"];

export type Session = { id: string; name: string; role: Role; username: string; accessToken: string };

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
  if (!accessToken || !supabaseConfigured()) return null;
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
