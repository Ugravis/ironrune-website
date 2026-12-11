import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { ensureBootstrapAdmin } from "../src/auth/admin-auth.js";
import { adminInvitations } from "../src/db/schema/index.js";
import { createTestAdmin, signIn, TEST_ORIGIN, testAdminAuth } from "./helpers/admin.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

describe("admin auth", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({
      database: testDb.connection,
      adminAuth: testAdminAuth,
      invitationRateLimit: { max: 1000, timeWindow: "1 minute" },
    });
    admin = await createTestAdmin(app);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  describe("sign-in", () => {
    it("accepts the right password and returns a session cookie", async () => {
      const { res, cookie } = await signIn(app, admin.email, admin.password);
      expect(res.statusCode).toBe(200);
      expect(cookie).toContain("ironrune.session_token=");
      const setCookie = String(res.headers["set-cookie"]);
      expect(setCookie).toMatch(/HttpOnly/i);
      expect(setCookie).toMatch(/SameSite=Lax/i);
    });

    it("rejects a wrong password", async () => {
      const { res, cookie } = await signIn(app, admin.email, "wrong-password-123");
      expect(res.statusCode).toBe(401);
      expect(cookie).toBe("");
    });

    it("has public sign-up disabled", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/sign-up/email",
        headers: { origin: TEST_ORIGIN },
        payload: { email: "intruder@test.dev", password: "intruder-password", name: "X" },
      });
      expect(res.statusCode).toBeGreaterThanOrEqual(400);
    });
  });

  describe("guard", () => {
    it("answers 401 without a session", async () => {
      const res = await app.inject({ method: "GET", url: "/v1/admin/me" });
      expect(res.statusCode).toBe(401);
    });

    it("answers 401 with a forged cookie", async () => {
      const res = await app.inject({
        method: "GET",
        url: "/v1/admin/me",
        headers: { cookie: "ironrune.session_token=forged.value" },
      });
      expect(res.statusCode).toBe(401);
    });

    it("returns the signed-in admin", async () => {
      const res = await app.inject({ method: "GET", url: "/v1/admin/me", headers: admin.headers });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ email: admin.email });
    });

    it("refuses a write from an untrusted origin", async () => {
      const res = await app.inject({
        method: "POST",
        url: "/v1/admin/invitations",
        headers: { ...admin.headers, origin: "https://evil.example" },
        payload: { email: "x@test.dev" },
      });
      expect(res.statusCode).toBe(403);
    });

    it("rejects a signed-out session", async () => {
      const session = await signIn(app, admin.email, admin.password);
      await app.inject({
        method: "POST",
        url: "/api/auth/sign-out",
        headers: { cookie: session.cookie, origin: TEST_ORIGIN },
      });
      const res = await app.inject({ method: "GET", url: "/v1/admin/me", headers: { cookie: session.cookie } });
      expect(res.statusCode).toBe(401);
    });
  });

  describe("invitations", () => {
    const invite = (email: string) =>
      app.inject({ method: "POST", url: "/v1/admin/invitations", headers: admin.headers, payload: { email } });
    const accept = (token: string, password = "invited-password-1") =>
      app.inject({ method: "POST", url: `/v1/invitations/${token}/accept`, payload: { name: "Nina", password } });

    it("creates an account from a link, once", async () => {
      const created = await invite("Nina@Test.dev");
      expect(created.statusCode).toBe(201);
      const { token, email } = created.json();
      expect(email).toBe("nina@test.dev");

      const preview = await app.inject({ method: "GET", url: `/v1/invitations/${token}` });
      expect(preview.json()).toMatchObject({ email: "nina@test.dev" });

      expect((await accept(token)).statusCode).toBe(201);
      expect((await accept(token)).statusCode).toBe(404);
      const { res } = await signIn(app, "nina@test.dev", "invited-password-1");
      expect(res.statusCode).toBe(200);
    });

    it("refuses a short password", async () => {
      const { token } = (await invite("short@test.dev")).json();
      expect((await accept(token, "short")).statusCode).toBe(400);
    });

    it("refuses an expired link", async () => {
      const { token } = (await invite("late@test.dev")).json();
      await testDb.connection.db.update(adminInvitations).set({ expiresAt: new Date(Date.now() - 1000) });
      expect((await accept(token)).statusCode).toBe(404);
    });

    it("refuses to invite an existing admin", async () => {
      expect((await invite(admin.email)).statusCode).toBe(409);
    });

    it("revokes a pending link", async () => {
      const { id, token } = (await invite("revoked@test.dev")).json();
      const res = await app.inject({ method: "DELETE", url: `/v1/admin/invitations/${id}`, headers: admin.headers });
      expect(res.statusCode).toBe(204);
      expect((await accept(token)).statusCode).toBe(404);
    });
  });

  describe("admins", () => {
    it("cannot remove itself", async () => {
      const res = await app.inject({ method: "DELETE", url: `/v1/admin/admins/${admin.user.id}`, headers: admin.headers });
      expect(res.statusCode).toBe(409);
    });

    it("removes another admin", async () => {
      const other = await createTestAdmin(app);
      const res = await app.inject({ method: "DELETE", url: `/v1/admin/admins/${other.user.id}`, headers: admin.headers });
      expect(res.statusCode).toBe(204);
      const me = await app.inject({ method: "GET", url: "/v1/admin/me", headers: other.headers });
      expect(me.statusCode).toBe(401);
    });
  });

  describe("password change", () => {
    it("checks the current password, then signs out the other sessions only", async () => {
      const other = await createTestAdmin(app);
      const second = await signIn(app, other.email, other.password);
      const change = (body: object) =>
        app.inject({ method: "POST", url: "/v1/admin/me/password", headers: other.headers, payload: body });

      expect((await change({ currentPassword: "nope", newPassword: "a-brand-new-password" })).statusCode).toBe(403);
      expect((await change({ currentPassword: other.password, newPassword: "short" })).statusCode).toBe(400);
      expect((await change({ currentPassword: other.password, newPassword: "a-brand-new-password" })).statusCode).toBe(204);

      const me = (cookie: string) => app.inject({ method: "GET", url: "/v1/admin/me", headers: { cookie } });
      expect((await me(other.headers.cookie)).statusCode).toBe(200);
      expect((await me(second.cookie)).statusCode).toBe(401);
      expect((await signIn(app, other.email, other.password)).res.statusCode).toBe(401);
      expect((await signIn(app, other.email, "a-brand-new-password")).res.statusCode).toBe(200);
    });
  });

  describe("bootstrap", () => {
    it("creates the env admin once and keeps it afterwards", async () => {
      const seed = { email: "Boot@Test.dev", password: "bootstrap-password" };
      expect(await ensureBootstrapAdmin(app.adminAuth, testDb.connection.db, seed)).toBe(true);
      expect(await ensureBootstrapAdmin(app.adminAuth, testDb.connection.db, seed)).toBe(false);
      const { res } = await signIn(app, "boot@test.dev", seed.password);
      expect(res.statusCode).toBe(200);
    });
  });
});
