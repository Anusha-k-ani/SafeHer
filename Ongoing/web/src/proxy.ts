import { NextResponse, type NextRequest } from "next/server";
import { sessionFromTokens, SESSION_COOKIE } from "@/lib/suraksha/auth";

export async function proxy(request: NextRequest) {
  const session = await sessionFromTokens(request.cookies.get(SESSION_COOKIE)?.value);
  if (!session) return NextResponse.redirect(new URL("/login?kind=authority", request.url));
  if (session.role !== "admin") return NextResponse.redirect(new URL(session.role === "public" ? "/" : "/authority", request.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
