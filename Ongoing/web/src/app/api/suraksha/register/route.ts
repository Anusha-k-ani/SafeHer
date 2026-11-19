import { NextResponse } from "next/server";
import { createSupabaseServer, supabaseConfigured } from "@/lib/supabase-server";
import { REFRESH_COOKIE, SESSION_COOKIE } from "@/lib/suraksha/auth";
import { json } from "@/lib/suraksha/http";

type RegisterBody = {
  email?: unknown;
  displayName?: unknown;
  username?: unknown;
  password?: unknown;
};

export async function POST(request: Request) {
  if (!supabaseConfigured()) {
    return json({ ok: false, error: "Registration is unavailable because authentication is not configured." }, 503);
  }

  let body: RegisterBody;
  try {
    body = await request.json() as RegisterBody;
  } catch {
    return json({ ok: false, error: "Please submit a valid registration form." }, 400);
  }

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
  const username = typeof body.username === "string" ? body.username.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return json({ ok: false, error: "Enter a valid email address." }, 400);
  }
  if (!displayName || displayName.length > 80) {
    return json({ ok: false, error: "Display name must be between 1 and 80 characters." }, 400);
  }
  if (!/^[a-z0-9_]{3,24}$/.test(username)) {
    return json({ ok: false, error: "Username must be 3–24 lowercase letters, numbers, or underscores." }, 400);
  }
  if (password.length < 8 || password.length > 128) {
    return json({ ok: false, error: "Password must be between 8 and 128 characters." }, 400);
  }

  const client = createSupabaseServer();
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { display_name: displayName, username } },
  });

  if (error) {
    if (error.code === "over_email_send_rate_limit") {
      return json({
        ok: false,
        error: "Supabase's email verification limit has been reached. Please wait before trying again, or contact the site administrator to configure a custom SMTP provider.",
      }, 429);
    }
    if (error.status === 429 || /rate limit|too many requests/i.test(error.message)) {
      return json({ ok: false, error: "Too many registration attempts. Please wait a little and try again." }, 429);
    }
    if (error.code === "email_address_invalid") {
      return json({ ok: false, error: "Supabase could not accept that email address. Use an active email address you can access." }, 400);
    }
    if (/database error saving new user/i.test(error.message)) {
      return json({ ok: false, error: "That username may already be in use. Choose another username and try again." }, 400);
    }
    return json({ ok: false, error: "We could not create the account. Check your details and try again." }, 400);
  }

  if (!data.user) {
    return json({ ok: false, error: "We could not create the account. Please try again." }, 500);
  }

  const payload: Record<string, unknown> = {
    ok: true,
    needsConfirmation: !data.session,
    role: "public",
    home: "/",
  };
  if (data.session) {
    payload.access_token = data.session.access_token;
    payload.refresh_token = data.session.refresh_token;
    payload.expires_in = data.session.expires_in;
    payload.name = displayName;
    payload.username = username;
  }
  const response = NextResponse.json(payload);
  if (data.session) {
    const secure = process.env.NODE_ENV === "production";
    response.cookies.set(SESSION_COOKIE, data.session.access_token, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: data.session.expires_in,
    });
    response.cookies.set(REFRESH_COOKIE, data.session.refresh_token, {
      httpOnly: true,
      secure,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
  }
  return response;
}
