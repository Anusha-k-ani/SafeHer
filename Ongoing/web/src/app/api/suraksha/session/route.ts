import { sessionFromRequest } from "@/lib/suraksha/auth";
import { fail, json, loginResponse, logoutResponse } from "@/lib/suraksha/http";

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
    },
  });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { email?: string; username?: string; password?: string };
    return loginResponse(body.email || body.username || "", body.password || "");
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  return logoutResponse(request);
}
