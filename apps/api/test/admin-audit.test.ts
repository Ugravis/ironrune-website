import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { createTestAdmin, testAdminAuth } from "./helpers/admin.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

describe("admin audit log", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection, adminAuth: testAdminAuth });
    admin = await createTestAdmin(app);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  const call = (method: "GET" | "PUT" | "POST" | "DELETE", url: string, payload?: object) =>
    app.inject({ method, url: `/v1/admin${url}`, headers: admin.headers, payload });

  it("records sign-ins and successful writes, newest first", async () => {
    expect((await call("PUT", "/config/player.maxHp", { value: 150 })).statusCode).toBe(200);
    expect((await call("PUT", "/config/player.maxHp", { value: 99999 })).statusCode).toBe(400);
    expect((await call("POST", "/banned-tags", { tag: "BAD" })).statusCode).toBe(204);
    const other = await createTestAdmin(app);
    expect((await call("DELETE", `/admins/${other.user.id}`)).statusCode).toBe(204);

    const log = (await call("GET", "/audit")).json();
    const mine = log.items.filter((e: { adminEmail: string }) => e.adminEmail === admin.email);
    expect(mine.map((e: { action: string; target: string }) => [e.action, e.target])).toEqual([
      ["admin.remove", other.email],
      ["tag.ban", "BAD"],
      ["config.update", "player.maxHp"],
      ["auth.sign_in", null],
    ]);
    expect(mine[2].details).toEqual({ value: 150 });
    // The removed admin's sign-in stays, with the copied email.
    expect(log.items.some((e: { adminEmail: string }) => e.adminEmail === other.email)).toBe(true);
  });

  it("never stores passwords and filters by group", async () => {
    const res = await call("POST", "/me/password", { currentPassword: admin.password, newPassword: "another-long-password" });
    expect(res.statusCode).toBe(204);
    const auth = (await call("GET", "/audit?group=auth")).json();
    const change = auth.items.find((e: { action: string }) => e.action === "auth.password_change");
    expect(change).toMatchObject({ adminEmail: admin.email, details: null });
    expect(JSON.stringify(auth)).not.toContain("another-long-password");
    expect(auth.items.every((e: { action: string }) => e.action.startsWith("auth."))).toBe(true);
  });

  it("needs a session", async () => {
    expect((await app.inject({ method: "GET", url: "/v1/admin/audit" })).statusCode).toBe(401);
  });
});
