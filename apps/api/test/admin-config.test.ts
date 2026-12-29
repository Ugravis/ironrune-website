import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { createTestAdmin, testAdminAuth } from "./helpers/admin.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

describe("admin config API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;
  let cabinet: { authorization: string };

  const put = (key: string, value: unknown) =>
    app.inject({ method: "PUT", url: `/v1/admin/config/${key}`, headers: admin.headers, payload: { value } });
  const entry = (config: { items: { key: string }[] }, key: string) => config.items.find((item) => item.key === key);

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({
      database: testDb.connection,
      adminAuth: testAdminAuth,
      publicCache: false,
      reviewRateLimit: { max: 100, timeWindow: "1 minute" },
    });
    admin = await createTestAdmin(app);
    cabinet = (await createTestCabinet(testDb.connection.db)).headers;
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  it("lists every registry key with its default", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/admin/config", headers: admin.headers });
    expect(res.statusCode).toBe(200);
    expect(entry(res.json(), "player.maxHp")).toMatchObject({ value: 100, overridden: false, updatedBy: null });
  });

  it("validates values against the registry", async () => {
    expect((await put("player.maxHp", 9999)).statusCode).toBe(400);
    expect((await put("player.maxHp", 105)).statusCode).toBe(400);
    expect((await put("player.maxHp", true)).statusCode).toBe(400);
    expect((await put("level.secret.enabled", 1)).statusCode).toBe(400);
    expect((await put("nope.key", 1)).statusCode).toBe(400);
  });

  it("bumps the version on every write and serves it to the cabinet", async () => {
    const first = await put("player.maxHp", 150);
    expect(first.statusCode).toBe(200);
    expect(entry(first.json(), "player.maxHp")).toMatchObject({ value: 150, overridden: true, updatedBy: "Test" });
    const v1 = first.json().version;

    const reset = await app.inject({ method: "DELETE", url: "/v1/admin/config/player.maxHp", headers: admin.headers });
    expect(entry(reset.json(), "player.maxHp")).toMatchObject({ value: 100, overridden: false });
    expect(reset.json().version).toBeGreaterThan(v1);

    await put("level.secret.enabled", false);
    const game = await app.inject({ method: "GET", url: "/v1/game/config", headers: cabinet });
    expect(game.json().values).toMatchObject({ "level.secret.enabled": false, "player.maxHp": 100 });
    const beat = await app.inject({
      method: "POST",
      url: "/v1/game/heartbeat",
      headers: cabinet,
      payload: { status: "idle", sessionId: null, gameVersion: "0.1.0" },
    });
    expect(beat.json().configVersion).toBe(game.json().version);
  });

  it("serves the boss HP set in the admin to the website", async () => {
    const bosses = async () => (await app.inject({ method: "GET", url: "/v1/bosses/hp" })).json();
    expect(await bosses()).toEqual({ excavator: 2000, proto_skormr: 3000, war_robot: 5000, skatkrormr: 8000 });
    await put("boss.excavator.hp", 2500);
    expect(await bosses()).toMatchObject({ excavator: 2500, proto_skormr: 3000 });
  });

  it("closes reviews with the site switch", async () => {
    const review = { rating: 4, body: "Très bon jeu.", locale: "fr", authorName: "Zoé" };
    await put("site.reviews.enabled", false);
    expect((await app.inject({ method: "GET", url: "/v1/features" })).json()).toEqual({ reviews: false });
    expect((await app.inject({ method: "POST", url: "/v1/reviews", payload: review })).statusCode).toBe(403);
    await put("site.reviews.enabled", true);
    expect((await app.inject({ method: "POST", url: "/v1/reviews", payload: review })).statusCode).toBe(201);
  });
});
