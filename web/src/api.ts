export type Language = "amharic" | "english";
export type User = {
  id: string;
  name: string;
  phone: string;
  telegramLinked: boolean;
  isBlocked: boolean;
  invalidCount: number;
};

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";
const USER_TOKEN_KEY = "lanchy_user_token";
const ADMIN_TOKEN_KEY = "lanchy_admin_token";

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
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export async function api<T>(
  path: string,
  options: RequestInit & { token?: string | null; admin?: boolean } = {},
): Promise<T> {
  const { token, admin, headers, ...init } = options;
  const authToken = token !== undefined ? token : admin ? getAdminToken() : getUserToken();
  const requestHeaders = new Headers(headers);
  if (init.body && !(init.body instanceof FormData)) {
    requestHeaders.set("Content-Type", "application/json");
  }
  if (authToken) requestHeaders.set("Authorization", `Bearer ${authToken}`);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers: requestHeaders });
  } catch {
    throw new ApiError("Could not reach Lanchy Safe. Check your connection and try again.", 0);
  }

  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("application/json")
    ? await response.json()
    : await response.text();
  if (!response.ok) {
    const payload = body as { message?: string; code?: string };
    throw new ApiError(payload.message ?? "Something went wrong. Please try again.", response.status, payload.code);
  }
  return body as T;
}

export function friendlyError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.code === "BLOCKED") return "Your account is currently limited. You can still check your status or request a review.";
    if (error.code === "TELEGRAM_REQUIRED") return "Link Telegram before sending an SOS. We can help you do that now.";
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
