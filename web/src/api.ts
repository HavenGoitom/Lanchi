export type Language = "amharic" | "english";
export type User = {
  id: string;
  name: string;
  phone: string;
  telegramLinked: boolean;
  isBlocked: boolean;
  invalidCount: number;
  sosDefaultMode?: "automatic" | "manual";
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const USER_TOKEN_KEY = "lanchy_user_token";
const ADMIN_TOKEN_KEY = "lanchy_admin_token";
const NO_REFRESH_PATHS = new Set(["/api/auth/login", "/api/auth/register", "/api/auth/refresh"]);

export function getUserToken(): string | null {
  return localStorage.getItem(USER_TOKEN_KEY);
}

export function setUserToken(token: string | null): void {
  if (token) localStorage.setItem(USER_TOKEN_KEY, token);
  else localStorage.removeItem(USER_TOKEN_KEY);
}

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string | null): void {
  if (token) localStorage.setItem(ADMIN_TOKEN_KEY, token);
  else localStorage.removeItem(ADMIN_TOKEN_KEY);
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code?: string,
    public details?: Array<{ path: string; message: string }>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function send(path: string, init: RequestInit, headers: Headers): Promise<Response> {
  try {
    // credentials: "include" lets the HttpOnly refresh cookie be sent and refreshed.
    return await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: "include" });
  } catch {
    throw new ApiError("Could not reach Lanchy Safe. Check your connection and try again.", 0);
  }
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    const payload = body as { message?: string; code?: string; errors?: Array<{ path: string; message: string }> };
    throw new ApiError(
      payload.message ?? "Something went wrong. Please try again.",
      response.status,
      payload.code,
      payload.errors,
    );
  }
  return body as T;
}

// Deduplicate concurrent refreshes so parallel 401s trigger a single rotation.
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;
  refreshInFlight = (async () => {
    try {
      const response = await fetch(`${API_BASE}/api/auth/refresh`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) return null;
      const data = (await response.json()) as { token?: string };
      if (!data.token) return null;
      setUserToken(data.token);
      return data.token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();
  return refreshInFlight;
}

export async function api<T>(
  path: string,
  options: RequestInit & { token?: string | null; admin?: boolean } = {},
): Promise<T> {
  const { token, admin, headers, ...init } = options;
  const isAdmin = Boolean(admin);
  const buildHeaders = (bearer: string | null | undefined): Headers => {
    const requestHeaders = new Headers(headers);
    if (init.body && !(init.body instanceof FormData)) {
      requestHeaders.set("Content-Type", "application/json");
    }
    if (bearer) requestHeaders.set("Authorization", `Bearer ${bearer}`);
    return requestHeaders;
  };

  const authToken = token !== undefined ? token : isAdmin ? getAdminToken() : getUserToken();
  let response = await send(path, init, buildHeaders(authToken));

  // Silent renewal: an expired access token is refreshed once, then the call is retried.
  if (response.status === 401 && !isAdmin && !NO_REFRESH_PATHS.has(path)) {
    const renewed = await refreshAccessToken();
    if (renewed) response = await send(path, init, buildHeaders(renewed));
  }
  return parseResponse<T>(response);
}

/** End the session on the server (revokes the refresh token) and clear local state. */
export async function logoutSession(): Promise<void> {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, { method: "POST", credentials: "include" });
  } catch {
    // Local sign-out still proceeds if the network is unavailable.
  }
  setUserToken(null);
}

export function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.details?.length) return error.details.map((detail) => detail.message).join(" ");
    if (error.code === "BLOCKED") return "Your account is currently limited. You can still check your status or request a review.";
    if (error.code === "TELEGRAM_REQUIRED") return "Link Telegram before sending an SOS. We can help you do that now.";
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
