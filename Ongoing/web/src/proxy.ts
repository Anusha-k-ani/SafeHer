import { NextResponse, type NextRequest } from "next/server";
import { sessionFromTokens, SESSION_COOKIE } from "@/lib/suraksha/auth";

/** Next.js 16 proxy (replaces middleware). CORS for Suraksha APIs + admin gate. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/suraksha")) {
    if (request.method === "OPTIONS") {
      return new NextResponse(null, { status: 204, headers: corsHeaders(request) });
    }
    const response = NextResponse.next();
    for (const [key, value] of Object.entries(corsHeaders(request))) {
      response.headers.set(key, value);
    }
    return response;
  }

  if (pathname.startsWith("/admin")) {
    const session = await sessionFromTokens(request.cookies.get(SESSION_COOKIE)?.value);
    if (!session) return NextResponse.redirect(new URL("/login?kind=authority", request.url));
    if (session.role !== "admin") {
      return NextResponse.redirect(new URL(session.role === "public" ? "/" : "/authority", request.url));
    }
  }

  return NextResponse.next();
}

function corsHeaders(request: NextRequest): Record<string, string> {
  const origin = request.headers.get("origin") || "*";
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET,POST,PATCH,PUT,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Refresh-Token",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

export const config = {
  matcher: ["/api/suraksha/:path*", "/admin/:path*"],
};
