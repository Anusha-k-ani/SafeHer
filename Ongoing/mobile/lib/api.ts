import * as SecureStore from "expo-secure-store";

const ACCESS_KEY = "suraksha_access_token";
const REFRESH_KEY = "suraksha_refresh_token";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export function apiBaseUrl(): string {
  const base = (process.env.EXPO_PUBLIC_API_BASE_URL || "").replace(/\/$/, "");
  return base;
}

export function isApiConfigured(): boolean {
  return Boolean(apiBaseUrl());
}

export async function getAccessToken(): Promise<string | null> {
  return SecureStore.getItemAsync(ACCESS_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return SecureStore.getItemAsync(REFRESH_KEY);
}

export async function setTokens(access: string | null, refresh: string | null): Promise<void> {
  if (access) await SecureStore.setItemAsync(ACCESS_KEY, access);
  else await SecureStore.deleteItemAsync(ACCESS_KEY);
  if (refresh) await SecureStore.setItemAsync(REFRESH_KEY, refresh);
  else await SecureStore.deleteItemAsync(REFRESH_KEY);
}

export async function clearTokens(): Promise<void> {
  await setTokens(null, null);
}

type ApiOptions = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  headers?: Record<string, string>;
  raw?: boolean;
};

export async function api<T = unknown>(path: string, options: ApiOptions = {}): Promise<T> {
  const base = apiBaseUrl();
  if (!base) {
    throw new ApiError("Set EXPO_PUBLIC_API_BASE_URL to your Suraksha web app URL.", 503);
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers || {}),
  };

  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  if (options.auth !== false) {
    const token = await getAccessToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    const refresh = await getRefreshToken();
    if (refresh) headers["x-refresh-token"] = refresh;
  }

  const res = await fetch(`${base}${path.startsWith("/") ? path : `/${path}`}`, {
    method: options.method || (options.body !== undefined ? "POST" : "GET"),
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  if (options.raw) {
    if (!res.ok) {
      const text = await res.text();
      throw new ApiError(text || `Request failed (${res.status})`, res.status);
    }
    return res as unknown as T;
  }

  let data: any = null;
  const text = await res.text();
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { ok: false, error: text || "Invalid JSON response" };
  }

  if (!res.ok) {
    throw new ApiError(data?.error || `Request failed (${res.status})`, res.status);
  }

  return data as T;
}
