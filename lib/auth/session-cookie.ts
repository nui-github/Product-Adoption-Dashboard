import { SESSION_COOKIE } from "./constants";
import type { AuthUser } from "./types";

/**
 * SIMULATION ONLY. The mock provider keeps the "session" in a cookie the browser writes, so the middleware can
 * redirect signed-out visitors before any page renders. Anyone can forge it: it protects nothing. A real backend
 * sets its own httpOnly, signed cookie with the same name and the middleware stays as it is.
 */
const MAX_AGE_SECONDS = 8 * 60 * 60;

const toBase64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromBase64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

export function writeSessionCookie(user: AuthUser) {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_COOKIE}=${toBase64Url(JSON.stringify(user))}; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax${secure}`;
}

export function clearSessionCookie() {
  document.cookie = `${SESSION_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
}

export function readSessionCookie(): AuthUser | null {
  const part = document.cookie.split("; ").find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  if (!part) return null;
  try {
    const v = JSON.parse(fromBase64Url(part.slice(SESSION_COOKIE.length + 1))) as Partial<AuthUser>;
    if (typeof v.name !== "string" || typeof v.email !== "string") return null;
    return { name: v.name, email: v.email };
  } catch {
    return null;
  }
}
