import { sessionFromRequest } from "@/lib/suraksha/auth";
import { fail, json, guestLoginResponse, loginResponse, logoutResponse } from "@/lib/suraksha/http";
import { enforceCitizenIpLimit } from "@/lib/suraksha/rate-limit";

export async function GET(request: Request) {
  const session = await sessionFromRequest(request);
  if (!session) return json({ ok: false, user: null }, 401);
  return json({
    ok: true,
    user: {
      id: session.id,
      name: session.name,
      role: session.role,
      username: session.username || session.name,
      guest: session.id.startsWith("u-anon-"),
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      email?: string;
      username?: string;
      password?: string;
      guest?: boolean;
      anonymous?: boolean;
      guest_id?: string;
    };
    if (body.guest || body.anonymous) {
      // Anonymous mobile use: no account, but minting is still capped per IP.
      await enforceCitizenIpLimit(request, "guest", 60, 3600);
      return guestLoginResponse(body.guest_id);
    }
    return loginResponse(body.email || body.username || "", body.password || "");
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  return logoutResponse(request);
}
