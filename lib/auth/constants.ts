/**
 * Auth constants shared by the middleware (edge runtime, so no imports from the app) and the browser code.
 * Keep this file free of React and Node APIs.
 */

/** The session cookie. In this build the browser writes it (simulation); a real backend sets it httpOnly and signed. */
export const SESSION_COOKIE = "aibox_session";

/** Pages a signed-out visitor may open. Everything else redirects to /login. */
export const PUBLIC_PATHS = ["/login", "/forgot-password"] as const;

export const isPublicPath = (pathname: string) => PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Where to go after signing in. Only a path on this site is accepted: anything else ("//evil.example", "https://…",
 * "/\evil") falls back to the home page, so the `next` parameter can't be used as an open redirect.
 */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/";
  if (isPublicPath(next.split("?")[0])) return "/";
  return next;
}
