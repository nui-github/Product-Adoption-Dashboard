"use client";

import { useEffect, useState } from "react";
import { authProvider, type AuthUser } from "./index";

/** The signed-in user: undefined while loading, null when signed out. */
export function useSession(): AuthUser | null | undefined {
  const [user, setUser] = useState<AuthUser | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void authProvider.getSession().then((u) => alive && setUser(u));
    return () => {
      alive = false;
    };
  }, []);
  return user;
}
