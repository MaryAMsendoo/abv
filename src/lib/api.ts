const CSRF_COOKIE_NAMES = ["__Host-abv_csrf", "abv_csrf"];

function readCsrfToken(): string | null {
  if (typeof document === "undefined") return null;
  for (const part of document.cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (CSRF_COOKIE_NAMES.includes(name)) {
      try {
        return decodeURIComponent(rest.join("="));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);

  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const token = readCsrfToken();
    if (token) headers.set("X-CSRF-Token", token);
  }

  const isServer = typeof window === "undefined";
  const baseUrl = isServer
    ? (process.env.BACKEND_URL ?? "http://localhost:3000").trim().replace(/\/+$/, "")
    : "";

  const response = await fetch(`${baseUrl}/api/v1${path}`, {
    ...init,
    headers,
    ...(isServer ? {} : { credentials: "same-origin" }),
  });

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(data?.error?.message ?? `Request failed (${response.status})`);
  }
  return data as T;
}
