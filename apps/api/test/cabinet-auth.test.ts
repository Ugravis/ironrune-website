import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { hashCabinetKey, hashesMatch, parseBearer } from "../src/auth/cabinet-key.js";
import { cabinets } from "../src/db/schema/index.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

describe("cabinet key helpers", () => {
  it("parses bearer headers", () => {
    expect(parseBearer("Bearer abc")).toBe("abc");
    expect(parseBearer("bearer abc")).toBe("abc");
    expect(parseBearer("Basic abc")).toBeNull();
    expect(parseBearer(undefined)).toBeNull();
  });

  it("compares hashes", () => {
    expect(hashesMatch(hashCabinetKey("a"), hashCabinetKey("a"))).toBe(true);
    expect(hashesMatch(hashCabinetKey("a"), hashCabinetKey("b"))).toBe(false);
    expect(hashesMatch(hashCabinetKey("a"), "00")).toBe(false);
  });
});

describe("/v1/game auth", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({
      database: testDb.connection,
      gameRateLimit: { max: 3, timeWindow: "1 minute" },
    });
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  it("rejects a missing key", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/game/whoami" });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ statusCode: 401, message: "Missing cabinet key" });
  });

  it("rejects a wrong key", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/v1/game/whoami",
      headers: { authorization: "Bearer irc_wrong" },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toMatchObject({ message: "Invalid cabinet key" });
  });

  it("accepts a valid key and updates last_seen_at", async () => {
    const { db } = testDb.connection;
    const { cabinet, headers } = await createTestCabinet(db, "hall");
    expect(cabinet.lastSeenAt).toBeNull();

    const res = await app.inject({ method: "GET", url: "/v1/game/whoami", headers });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ id: cabinet.id, name: "hall" });

    const [row] = await db.select().from(cabinets).where(eq(cabinets.id, cabinet.id));
    expect(row!.lastSeenAt).toBeInstanceOf(Date);
  });

  it("lets the WebGL game call from any origin, PATCH included", async () => {
    const origin = "http://localhost:3000";
    const preflight = (url: string) =>
      app.inject({
        method: "OPTIONS",
        url,
        headers: {
          origin,
          "access-control-request-method": "PATCH",
          "access-control-request-headers": "authorization,content-type",
        },
      });

    const game = await preflight("/v1/game/sessions/3f2b8c1e-6a4d-4e2f-9b7a-1c2d3e4f5a6b");
    expect(game.statusCode).toBe(204);
    expect(game.headers["access-control-allow-origin"]).toBe("*");
    expect(game.headers["access-control-allow-methods"]).toContain("PATCH");
    expect(game.headers["access-control-allow-headers"]).toContain("authorization");

    // Errors must be readable by the game too.
    const denied = await app.inject({ method: "GET", url: "/v1/game/whoami", headers: { origin } });
    expect(denied.statusCode).toBe(401);
    expect(denied.headers["access-control-allow-origin"]).toBe("*");
    expect(denied.headers["access-control-expose-headers"]).toContain("retry-after");

    // The other routes keep the site-only policy.
    expect((await preflight("/v1/reviews")).headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("rate limits per cabinet", async () => {
    const first = await createTestCabinet(testDb.connection.db);
    const second = await createTestCabinet(testDb.connection.db);
    const call = (headers: Record<string, string>) =>
      app.inject({ method: "GET", url: "/v1/game/whoami", headers });

    for (let i = 0; i < 3; i++) expect((await call(first.headers)).statusCode).toBe(200);
    const limited = await call(first.headers);
    expect(limited.statusCode).toBe(429);
    expect(limited.headers["retry-after"]).toBeDefined();
    expect((await call(second.headers)).statusCode).toBe(200);
  });
});
