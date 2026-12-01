import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, isPublicPath, safeNext } from "@/lib/auth/constants";

/**
 * Sends signed-out visitors to /login (remembering where they were going) and signed-in ones away from it.
 * It only checks that the session cookie exists. Real protection is the backend: every /api route must verify
 * the session itself (docs/API-CONTRACT.md, "Auth"). In this build the cookie is a simulation.
 */
export function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const signedIn = Boolean(req.cookies.get(SESSION_COOKIE)?.value);

  if (!signedIn && !isPublicPath(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    const target = safeNext(pathname + search);
    if (target !== "/") url.searchParams.set("next", target);
    return NextResponse.redirect(url);
  }
  if (signedIn && pathname === "/login") {
    return NextResponse.redirect(new URL(safeNext(req.nextUrl.searchParams.get("next")), req.url));
  }
  return NextResponse.next();
}

export const config = {
  // Not pages: Next internals, API routes, and files with an extension (images, fonts, the favicon).
  matcher: ["/((?!_next/|api/|.*\\..*).*)"],
};
