import type { FastifyInstance } from "fastify";
import type { AdminAuthOptions } from "../../src/auth/admin-auth.js";
import { createAdminAccount } from "../../src/auth/admin-auth.js";

export const TEST_ORIGIN = "http://localhost:3000";

export const testAdminAuth: AdminAuthOptions = {
  secret: "test-secret-test-secret-test-secret-1234",
  baseURL: TEST_ORIGIN,
  trustedOrigins: [TEST_ORIGIN],
  secureCookies: false,
  rateLimit: false,
};

/** Signs in through Better Auth and returns the `cookie` header to replay. */
export async function signIn(app: FastifyInstance, email: string, password: string) {
  const res = await app.inject({
    method: "POST",
    url: "/api/auth/sign-in/email",
    headers: { origin: TEST_ORIGIN },
    payload: { email, password },
  });
  const cookie = res.cookies.map((c) => `${c.name}=${c.value}`).join("; ");
  return { res, cookie };
}

export async function createTestAdmin(app: FastifyInstance, email = `admin-${crypto.randomUUID()}@test.dev`) {
  const password = "correct-horse-battery";
  const user = await createAdminAccount(app.adminAuth, { email, name: "Test", password });
  const { cookie } = await signIn(app, email, password);
  return { user, email, password, headers: { cookie } };
}
