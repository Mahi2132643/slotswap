"use client";

export type ApiError = { code: string; message: string; fields?: Record<string, string> };

export async function apiFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    credentials: "same-origin",
    cache: "no-store",
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    let fields: Record<string, string> | undefined;
    try {
      const body = await res.json();
      message = body?.error?.message || message;
      fields = body?.error?.fields;
    } catch {
      /* ignore */
    }
    const err = new Error(message) as Error & { status?: number; fields?: Record<string, string> };
    err.status = res.status;
    err.fields = fields;
    throw err;
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export const api = {
  get: <T>(url: string) => apiFetch<T>(url),
  post: <T>(url: string, body?: unknown) =>
    apiFetch<T>(url, { method: "POST", body: body ? JSON.stringify(body) : undefined }),
  patch: <T>(url: string, body?: unknown) =>
    apiFetch<T>(url, { method: "PATCH", body: body ? JSON.stringify(body) : undefined }),
  del: <T>(url: string, body?: unknown) =>
    apiFetch<T>(url, { method: "DELETE", body: body ? JSON.stringify(body) : undefined }),
};
