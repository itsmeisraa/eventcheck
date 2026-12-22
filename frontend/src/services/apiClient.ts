const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(
  /\/+$/,
  "",
);

export const TOKEN_STORAGE_KEY = "eventtracker_access_token";

export class ApiError extends Error {
  status: number;
  code?: string;
  usedAt?: string;
  detail: unknown;

  constructor(
    message: string,
    status: number,
    options?: { code?: string; usedAt?: string; detail?: unknown },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = options?.code;
    this.usedAt = options?.usedAt;
    this.detail = options?.detail;
  }
}

type ColdStartListener = (isWaking: boolean) => void;
const coldStartListeners = new Set<ColdStartListener>();
let activeSlowRequests = 0;

function notifyColdStart() {
  const waking = activeSlowRequests > 0;
  coldStartListeners.forEach((listener) => listener(waking));
}

export function subscribeColdStart(listener: ColdStartListener): () => void {
  coldStartListeners.add(listener);
  listener(activeSlowRequests > 0);
  return () => {
    coldStartListeners.delete(listener);
  };
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || sessionStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null, remember = true): void {
  try {
    localStorage.removeItem(TOKEN_STORAGE_KEY);
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    if (token) {
      if (remember) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
      }
    }
  } catch {
    // Ignore storage errors
  }
}

function parseErrorPayload(body: unknown, fallbackStatus: number): ApiError {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") {
      return new ApiError(detail, fallbackStatus, { detail });
    }
    if (detail && typeof detail === "object") {
      const d = detail as { code?: string; message?: string; used_at?: string };
      return new ApiError(d.message || `Request failed (${fallbackStatus})`, fallbackStatus, {
        code: d.code,
        usedAt: d.used_at,
        detail,
      });
    }
    if (Array.isArray(detail) && detail.length > 0) {
      const first = detail[0] as { msg?: string; loc?: string[] };
      const field = Array.isArray(first.loc) ? first.loc.slice(1).join(".") : "";
      const msg = first.msg || "Validation error";
      return new ApiError(field ? `${field}: ${msg}` : msg, fallbackStatus, { detail });
    }
  }
  return new ApiError(`Request failed (${fallbackStatus})`, fallbackStatus, { detail: body });
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  auth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, auth = true, headers, ...rest } = options;
  const reqHeaders = new Headers(headers);

  if (body !== undefined && !reqHeaders.has("Content-Type")) {
    reqHeaders.set("Content-Type", "application/json");
  }
  if (auth) {
    const token = getStoredToken();
    if (token) {
      reqHeaders.set("Authorization", `Bearer ${token}`);
    }
  }

  let markedSlow = false;
  const slowTimer = window.setTimeout(() => {
    markedSlow = true;
    activeSlowRequests += 1;
    notifyColdStart();
  }, 2500);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (response.status === 204) {
      return undefined as T;
    }

    const contentType = response.headers.get("content-type") || "";
    const parsed = contentType.includes("application/json")
      ? await response.json()
      : await response.text();

    if (!response.ok) {
      throw parseErrorPayload(parsed, response.status);
    }
    return parsed as T;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    throw new ApiError(
      "Unable to reach the server. Check your connection or wait for the server to wake up.",
      0,
      { code: "NETWORK_ERROR" },
    );
  } finally {
    window.clearTimeout(slowTimer);
    if (markedSlow) {
      activeSlowRequests = Math.max(0, activeSlowRequests - 1);
      notifyColdStart();
    }
  }
}
