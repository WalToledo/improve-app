import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";

// Chequeo optimista (solo cookie): la validación real la hace cada página/endpoint.
export function proxy(request: NextRequest) {
  if (getSessionCookie(request)) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return Response.json({ error: "no autorizado" }, { status: 401 });
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

export const config = {
  matcher: [
    "/((?!login|registro|api/auth|api/avisos|sw.js|manifest.webmanifest|robots.txt|llms.txt|\\.well-known|icon|apple-icon|_next/static|_next/image|favicon.ico).*)",
  ],
};
