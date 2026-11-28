import { NextResponse } from "next/server";
import { createSupabaseServer, supabaseConfigured } from "@/lib/supabase-server";
import {
  REFRESH_COOKIE,
  SESSION_COOKIE,
  authenticateLocal,
  issueLocalSession,
  sessionFromRequest,
  tokensFromRequest,
  type Session,
} from "./auth";
import { homeFor } from "./domain";

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(data, { status, headers });
}

export function fail(error: unknown, status = 400) {
  const message = error instanceof Error ? error.message : "Request failed";
  let code = status;
  if (/sign in required/i.test(message)) code = 401;
  else if (/not allowed|only a|cannot|public login/i.test(message)) code = 403;
  else if (/too many requests|too many submissions/i.test(message)) code = 429;
  return json({ ok: false, error: message }, code);
}

export async function requireUser(request: Request): Promise<Session> {
  const session = await sessionFromRequest(request);
  if (!session) throw new Error("Sign in required");
  return session;
}

export async function loginResponse(emailOrUsername: string, password: string) {
  // Local demo accounts remain available for viva / offline demos even when Supabase is configured.
  const local = authenticateLocal(emailOrUsername, password);
  if (local) {
    const token = issueLocalSession(local);
    // access_token is required by the mobile app (Bearer). Cookie is for the web UI.
    const res = json({
      ok: true,
      role: local.role,
      name: local.name,
      username: local.username,
      home: local.home,
      access_token: token,
      expires_in: 12 * 60 * 60,
    });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 12 * 60 * 60,
    });
    return res;
  }

  if (!supabaseConfigured()) {
    return json({
      ok: false,
      error: "Unknown username or password. Local demo accounts: citizen, supervisor, reviewer, patrol, municipal, admin.",
    }, 401);
  }

  const client = createSupabaseServer();
  const { data, error } = await client.auth.signInWithPassword({ email: emailOrUsername.trim().toLowerCase(), password });
  if (error || !data.session || !data.user) return json({ ok: false, error: "Email or password is incorrect." }, 401);
  const { data: profile, error: profileError } = await client.from("profiles")
    .select("display_name, role, username").eq("id", data.user.id).single();
  if (profileError || !profile) {
    await client.auth.signOut({ scope: "local" });
    return json({ ok: false, error: "This account has no profile. Contact an administrator." }, 403);
  }
  const res = json({
    ok: true,
    role: profile.role,
    name: profile.display_name || data.user.email,
    username: profile.username || data.user.email,
    home: homeFor(profile.role),
    access_token: data.session.access_token,
    refresh_token: data.session.refresh_token,
    expires_in: data.session.expires_in,
  });
  const secure = process.env.NODE_ENV === "production";
  res.cookies.set(SESSION_COOKIE, data.session.access_token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: data.session.expires_in });
  res.cookies.set(REFRESH_COOKIE, data.session.refresh_token, { httpOnly: true, secure, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 30 });
  return res;
}

export async function logoutResponse(request: Request) {
  const { accessToken, refreshToken } = tokensFromRequest(request);
  if (accessToken && refreshToken && supabaseConfigured() && !accessToken.startsWith("local.")) {
    const client = createSupabaseServer(accessToken);
    await client.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
    await client.auth.signOut();
  }
  const res = json({ ok: true });
  for (const name of [SESSION_COOKIE, REFRESH_COOKIE]) {
    res.cookies.set(name, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/", maxAge: 0 });
  }
  return res;
}
