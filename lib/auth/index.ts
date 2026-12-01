import { SESSION_COOKIE } from "./constants";
import { clearSessionCookie, readSessionCookie, writeSessionCookie } from "./session-cookie";
import { AuthError, type AuthProvider, type AuthUser } from "./types";

export { AuthError, isAuthErrorCode } from "./types";
export type { AuthProvider, AuthUser, AuthErrorCode } from "./types";

/** The account offered in the simulated Microsoft dialog. Not a real person: `.example` never resolves. */
export const DEMO_MICROSOFT_ACCOUNT: AuthUser = { name: "Demo Manager", email: "manager@contoso.example" };

/**
 * Simulated sign-in (default). Nothing is checked and nothing leaves the browser: choosing the demo account in the
 * dialog signs you in. It exists so managers can see the screens and a developer can see where the real calls go.
 * Switch to the backend with NEXT_PUBLIC_AUTH_PROVIDER=api.
 */
const mockProvider: AuthProvider = {
  simulated: true,
  async getSession() {
    return readSessionCookie();
  },
  async signInWithMicrosoft(_next, account = DEMO_MICROSOFT_ACCOUNT) {
    writeSessionCookie({ name: account.name, email: account.email });
  },
  async signOut() {
    clearSessionCookie();
  },
};

const BASE = process.env.NEXT_PUBLIC_API_BASE_URL ?? "/api";

/**
 * Backend provider — TODO for the backend integration (docs/API-CONTRACT.md, "Auth").
 * The server owns the session: it sets the httpOnly cookie named SESSION_COOKIE ("aibox_session"), which the middleware
 * only checks for presence. The browser never sees a token.
 */
const apiProvider: AuthProvider = {
  simulated: false,
  async getSession() {
    try {
      const res = await fetch(`${BASE}/auth/session`, { credentials: "include" });
      if (!res.ok) return null;
      const v = (await res.json()) as Partial<AuthUser>;
      return typeof v.name === "string" && typeof v.email === "string" ? { name: v.name, email: v.email } : null;
    } catch {
      return null;
    }
  },
  async signInWithMicrosoft(next) {
    // Full-page navigation: the server redirects to Microsoft (authorization code + PKCE) and back to `next`.
    window.location.assign(`${BASE}/auth/microsoft/login?next=${encodeURIComponent(next)}`);
    await new Promise<never>(() => {});
  },
  async signOut() {
    try {
      await fetch(`${BASE}/auth/logout`, { method: "POST", credentials: "include" });
    } catch {
      throw new AuthError("unavailable");
    }
    clearSessionCookie();
  },
};

/** NEXT_PUBLIC_AUTH_PROVIDER = "mock" (default) | "api" */
export const authProvider: AuthProvider = process.env.NEXT_PUBLIC_AUTH_PROVIDER === "api" ? apiProvider : mockProvider;

export { SESSION_COOKIE };
