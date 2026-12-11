import { withBasePath } from "@/env";

export type SignInResult = "ok" | "invalid" | "rateLimited" | "generic";

/** Signs in through the site's `/api/auth` proxy: the session cookie lands on the site origin. */
export async function signIn(email: string, password: string): Promise<SignInResult> {
  try {
    const res = await fetch(withBasePath("/api/auth/sign-in/email"), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (res.ok) return "ok";
    if (res.status === 401 || res.status === 400 || res.status === 403) return "invalid";
    if (res.status === 429) return "rateLimited";
    return "generic";
  } catch {
    return "generic";
  }
}
