import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api, ApiError, clearTokens, isApiConfigured, setTokens } from "./api";
import { homeFor, type AuthUser, type Role } from "./types";

type LoginKind = "user" | "authority";

type AuthContextValue = {
  user: AuthUser | null;
  loading: boolean;
  configured: boolean;
  login: (email: string, password: string, kind: LoginKind) => Promise<string>;
  register: (input: { email: string; password: string; displayName: string; username: string }) => Promise<{ needsConfirmation: boolean; home?: string }>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  home: string | null;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const configured = isApiConfigured();

  const refresh = useCallback(async () => {
    if (!isApiConfigured()) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const data = await api<{ ok: boolean; user: AuthUser | null }>("/api/suraksha/session", { method: "GET" });
      setUser(data.user);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        await clearTokens();
      }
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const login = useCallback(async (email: string, password: string, kind: LoginKind) => {
    const data = await api<{
      ok: boolean;
      role: Role;
      name: string;
      username: string;
      home: string;
      access_token?: string;
      refresh_token?: string;
      error?: string;
    }>("/api/suraksha/session", {
      method: "POST",
      auth: false,
      body: { email, password },
    });

    if (!data.access_token) {
      throw new ApiError("Login succeeded but no access token was returned.", 500);
    }

    if (kind === "user" && data.role !== "public") {
      throw new ApiError("That account is an authority login. Switch to Authority Login.", 403);
    }
    if (kind === "authority" && data.role === "public") {
      throw new ApiError("That account is a public login. Switch to User Login.", 403);
    }

    await setTokens(data.access_token, data.refresh_token || null);
    const session = await api<{ ok: boolean; user: AuthUser }>("/api/suraksha/session", { method: "GET" });
    setUser(session.user);
    return homeFor(session.user.role);
  }, []);

  const register = useCallback(async (input: { email: string; password: string; displayName: string; username: string }) => {
    const data = await api<{
      ok: boolean;
      needsConfirmation?: boolean;
      access_token?: string;
      refresh_token?: string;
      role?: Role;
      name?: string;
      username?: string;
    }>("/api/suraksha/register", {
      method: "POST",
      auth: false,
      body: input,
    });

    if (data.needsConfirmation || !data.access_token) {
      return { needsConfirmation: true };
    }

    await setTokens(data.access_token, data.refresh_token || null);
    await refresh();
    return { needsConfirmation: false, home: homeFor("public") };
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api("/api/suraksha/session", { method: "DELETE" });
    } catch {
      // still clear local tokens
    }
    await clearTokens();
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      loading,
      configured,
      login,
      register,
      logout,
      refresh,
      home: user ? homeFor(user.role) : null,
    }),
    [user, loading, configured, login, register, logout, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

export { homeFor };
