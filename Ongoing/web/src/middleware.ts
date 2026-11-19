import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/** Allow Expo (and other native) clients to call Suraksha APIs with Bearer tokens. */
export function middleware(request: NextRequest) {
  if (!request.nextUrl.pathname.startsWith("/api/suraksha")) {
    return NextResponse.next();
  }

  if (request.method === "OPTIONS") {
    return new NextResponse(null, {
      status: 204,
      headers: corsHeaders(request),
    });
  }

  const response = NextResponse.next();
  const headers = corsHeaders(request);
  for (const [key, value] of Object.entries(headers)) {
    response.headers.set(key, value);
  }
  return response;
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
  matcher: ["/api/suraksha/:path*"],
};
