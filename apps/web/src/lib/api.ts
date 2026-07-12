let csrfToken: string | null = null;

export class ApiRequestError extends Error {
  constructor(message: string, public readonly code: string, public readonly details: unknown) { super(message); }
}

export function setCsrfToken(token: string | null): void { csrfToken = token; }

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("content-type", "application/json");
  if (csrfToken && init.method && !["GET", "HEAD"].includes(init.method)) headers.set("x-csrf-token", csrfToken);
  const response = await fetch(`/api/v1${path}`, { ...init, headers, credentials: "include" });
  const payload = await response.json() as { data?: T; error?: { code: string; message: string; details: unknown } };
  if (!response.ok || payload.error) throw new ApiRequestError(payload.error?.message ?? "The request failed.", payload.error?.code ?? "REQUEST_FAILED", payload.error?.details);
  return payload.data as T;
}
