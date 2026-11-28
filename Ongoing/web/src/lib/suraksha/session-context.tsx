"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { Role } from "./domain";

export type SessionUser = { id: string; name: string; role: Role; username: string };

type SessionContextValue = {
  user: SessionUser | null;
  loading: boolean;
  refresh: () => Promise<SessionUser | null>;
  logout: () => Promise<void>;
};

const SessionContext = createContext<SessionContextValue>({
  user: null,
  loading: true,
  refresh: async () => null,
  logout: async () => undefined,
});

async function fetchSession(): Promise<SessionUser | null> {
  const res = await fetch("/api/suraksha/session", { cache: "no-store", credentials: "same-origin" });
  if (!res.ok) return null;
  const data = await res.json();
  return data.user || null;
}

export function SessionProvider({
  children,
  initialUser = null,
}: {
  children: React.ReactNode;
  initialUser?: SessionUser | null;
}) {
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(initialUser);
  const [loading, setLoading] = useState(!initialUser);

  const refresh = useCallback(async () => {
    const next = await fetchSession();
    setUser(next);
    setLoading(false);
    return next;
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/suraksha/session", { method: "DELETE", credentials: "same-origin" });
    setUser(null);
  }, []);

  useEffect(() => {
    // Keep client nav in sync after login/signup and route changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Session sync from the API after navigation.
    refresh().catch(() => setLoading(false));
  }, [refresh, pathname]);

  useEffect(() => {
    setUser(initialUser);
    if (initialUser) setLoading(false);
  }, [initialUser]);

  return <SessionContext.Provider value={{ user, loading, refresh, logout }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}

export function isAuthority(role: Role | undefined): boolean {
  return role === "supervisor" || role === "reviewer" || role === "admin" || role === "patrol" || role === "municipal";
}
