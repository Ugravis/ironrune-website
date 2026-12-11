import "server-only";
import { type Admin, adminSchema } from "@ironrune/shared";
import { getLocale } from "next-intl/server";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import type { z } from "zod";
import { redirect } from "@/i18n/navigation";
import { serverApiUrl } from "./api";

// Server-side calls to `/v1/admin/*`, replaying the visitor's session cookie.

export class AdminApiError extends Error {
  constructor(
    readonly status: number,
    /** API error message, used to pick a translated message. */
    readonly body: { message?: string } | null,
  ) {
    super(`Admin API answered ${status}`);
  }
}

async function redirectToLogin(): Promise<never> {
  return redirect({ href: "/admin/login", locale: await getLocale() });
}

export async function adminFetch(path: string, init: RequestInit = {}): Promise<Response> {
  // Admin data is per request: never prerendered.
  await connection();
  const cookie = (await cookies()).toString();
  const headers = new Headers(init.headers);
  headers.set("cookie", cookie);
  if (init.body !== undefined) headers.set("content-type", "application/json");
  return fetch(`${serverApiUrl}/v1/admin${path}`, { ...init, headers, cache: "no-store" });
}

/** GET + validation. Redirects to the login page when the session is gone. */
export async function adminGet<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const res = await adminFetch(path);
  if (res.status === 401) return redirectToLogin();
  if (!res.ok) throw new AdminApiError(res.status, await res.json().catch(() => null));
  return schema.parse(await res.json());
}

/** Writes from server actions: returns the status so the caller can map errors. */
export async function adminSend(method: "POST" | "PUT" | "PATCH" | "DELETE", path: string, body?: unknown) {
  const res = await adminFetch(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
  if (res.status === 401) return redirectToLogin();
  const data: unknown = res.status === 204 ? null : await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

const meSchema = adminSchema.omit({ createdAt: true });

/** Signed-in admin, or `null`. Memoized per request. */
export const getCurrentAdmin = cache(async (): Promise<Omit<Admin, "createdAt"> | null> => {
  try {
    const res = await adminFetch("/me");
    if (!res.ok) return null;
    return meSchema.parse(await res.json());
  } catch {
    return null;
  }
});

/** Same as `getCurrentAdmin`, redirecting to the login page when signed out. */
export async function requireCurrentAdmin() {
  return (await getCurrentAdmin()) ?? redirectToLogin();
}
