export interface AuthUser {
  name: string;
  email: string;
}

/**
 * Why a sign-in failed. The UI maps each code to a message; never show a server's raw text.
 * - denied: Microsoft accepted the account but this app doesn't let it in (wrong tenant, not in the allowed group)
 * - failed: the Microsoft round trip didn't finish (cancelled, expired, bad state)
 */
export type AuthErrorCode = "denied" | "failed" | "unavailable";

export const isAuthErrorCode = (v: unknown): v is AuthErrorCode => v === "denied" || v === "failed" || v === "unavailable";

export class AuthError extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(code);
  }
}

/**
 * Everything the UI needs from authentication. Components use `authProvider` (lib/auth), never `fetch`.
 * Contract for the real backend: docs/API-CONTRACT.md, "Auth". The only way in is the company's Microsoft account.
 */
export interface AuthProvider {
  /** true = this build fakes sign-in (no real check). The UI says so on the login page. */
  readonly simulated: boolean;
  /** The signed-in user, or null. */
  getSession(): Promise<AuthUser | null>;
  /**
   * Sign in with the company's Microsoft account (Entra ID SSO).
   * Real: redirects the browser to the server, which redirects to Microsoft, and never returns.
   * Simulated: signs in as `account` (chosen in the simulated dialog).
   */
  signInWithMicrosoft(next: string, account?: AuthUser): Promise<void>;
  signOut(): Promise<void>;
}
