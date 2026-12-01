import { LoginScreen } from "@/components/auth/login-screen";
import { isAuthErrorCode } from "@/lib/auth";
import { safeNext } from "@/lib/auth/constants";

export const metadata = { title: "Sign in · Ai-BOX Product Adoption Dashboard" };

type Param = string | string[] | undefined;
const first = (v: Param) => (Array.isArray(v) ? v[0] : v);

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: Param; error?: Param }> }) {
  const { next, error } = await searchParams;
  const code = first(error);
  return <LoginScreen next={safeNext(first(next))} initialError={isAuthErrorCode(code) ? code : undefined} />;
}
