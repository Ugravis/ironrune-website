import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { cabinets, gameEvents, gameSessions, levelRuns } from "../src/db/schema/index.js";
import { TtlCache } from "../src/lib/ttl-cache.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const DAY = 24 * 3600 * 1000;
const uuid = () => crypto.randomUUID();

describe("public read API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let cabinetId: string;
  const ids = { best: uuid(), second: uuid(), old: uuid(), untagged: uuid(), running: uuid() };
  const forgeRun = uuid();

  const get = (url: string, server = app) => server.inject({ method: "GET", url: `/v1${url}` });

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection, timezone: "Europe/Paris", publicCache: false });
    const { db } = testDb.connection;
    cabinetId = (await createTestCabinet(db)).cabinet.id;

    const now = Date.now();
    const session = (id: string, tag: string | null, score: number | null, endedAgoMs: number | null) => ({
      id,
      cabinetId,
      gameVersion: "0.1.0",
      playerTag: tag,
      finalScore: score,
      outcome: score === null ? null : ("game_over" as const),
      startedAt: new Date(now - (endedAgoMs ?? 0) - 600_000),
      endedAt: endedAgoMs === null ? null : new Date(now - endedAgoMs),
    });
    await db.insert(gameSessions).values([
      session(ids.best, "AAA", 9000, 60_000),
      session(ids.second, "BBB", 5000, 120_000),
      session(ids.old, "OLD", 20_000, 60 * DAY),
      session(ids.untagged, null, 99_999, 60_000),
      session(ids.running, null, null, null),
    ]);
    await db.insert(levelRuns).values([
      { id: uuid(), sessionId: ids.best, level: "mine", outcome: "cleared", score: 1500, durationMs: 200_000, startedAt: new Date(now - 500_000), endedAt: new Date(now - 300_000) },
      { id: forgeRun, sessionId: ids.best, level: "forge", outcome: "died", score: 3000, durationMs: 250_000, damageDealt: 400, damageTaken: 100, startedAt: new Date(now - 300_000), endedAt: new Date(now - 60_000) },
      { id: uuid(), sessionId: ids.second, level: "forge", outcome: "died", score: 4000, durationMs: 100_000, startedAt: new Date(now - 300_000), endedAt: new Date(now - 120_000) },
    ]);
    const event = (type: "enemy_killed" | "player_died", payload: Record<string, unknown>) => ({
      id: uuid(),
      levelRunId: forgeRun,
      tMs: 1000,
      type,
      payload,
    });
    await db.insert(gameEvents).values([
      event("enemy_killed", { enemy: "carrier", ability: "basic" }),
      event("enemy_killed", { enemy: "war_robot", ability: "ultimate" }),
      event("player_died", { killer: "founder" }),
    ]);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  describe("GET /v1/leaderboard", () => {
    it("ranks ended, tagged games by final score", async () => {
      const res = await get("/leaderboard");
      expect(res.statusCode).toBe(200);
      expect(res.headers["cache-control"]).toMatch(/public, max-age=30/);
      const body = res.json();
      expect(body).toMatchObject({ level: null, period: "all" });
      expect(body.entries.map((e: { playerTag: string }) => e.playerTag)).toEqual(["OLD", "AAA", "BBB"]);
      expect(body.entries[1]).toMatchObject({ rank: 2, sessionId: ids.best, score: 9000 });
    });

    it("filters by period and limit", async () => {
      const week = (await get("/leaderboard?period=month")).json();
      expect(week.entries.map((e: { playerTag: string }) => e.playerTag)).not.toContain("OLD");
      expect((await get("/leaderboard?limit=1")).json().entries).toHaveLength(1);
    });

    it("ranks level runs for a level", async () => {
      const body = (await get("/leaderboard?level=forge")).json();
      expect(body.entries.map((e: { score: number }) => e.score)).toEqual([4000, 3000]);
    });

    it("rejects invalid filters", async () => {
      expect((await get("/leaderboard?level=moon")).statusCode).toBe(400);
      expect((await get("/leaderboard?limit=1000")).statusCode).toBe(400);
    });
  });

  describe("GET /v1/sessions/:id", () => {
    it("summarises a game", async () => {
      const res = await get(`/sessions/${ids.best}`);
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({
        id: ids.best,
        playerTag: "AAA",
        finalScore: 9000,
        rank: 2,
        bossesDefeated: ["war_robot"],
        levels: [
          { level: "mine", kills: 0, score: 1500 },
          { level: "forge", kills: 2, outcome: "died", damageTaken: 100 },
        ],
      });
    });

    it("has no rank while the game runs", async () => {
      const res = await get(`/sessions/${ids.running}`);
      expect(res.json()).toMatchObject({ rank: null, endedAt: null, levels: [] });
      // Not cached: the QR code page must pick up the tag as soon as the game ends.
      expect(res.headers["cache-control"]).toBe("no-store");
    });

    it("returns 404 for an unknown game", async () => {
      expect((await get(`/sessions/${uuid()}`)).statusCode).toBe(404);
    });
  });

  it("GET /v1/stats/overview", async () => {
    expect((await get("/stats/overview")).json()).toEqual({
      gamesPlayed: 5,
      playTimeMs: 550_000,
      enemiesKilled: 2,
      bossesDefeated: 1,
      bestScore: 20_000,
      deadliestFoe: { source: "founder", deaths: 1 },
      deadliestLevel: { level: "forge", deaths: 2 },
    });
  });

  describe("GET /v1/cabinet/status", () => {
    it("is offline when no cabinet was seen recently", async () => {
      const body = (await get("/cabinet/status")).json();
      expect(body).toMatchObject({ online: false, playing: false, lastSeenAt: null });
      expect(body.attendance).toMatchObject({ days: 30, timezone: "Europe/Paris" });
      expect(body.attendance.byHour).toHaveLength(24);
      const games = body.attendance.byHour.reduce((n: number, h: { games: number }) => n + h.games, 0);
      expect(games).toBe(4);
    });

    it("is online and playing after a recent heartbeat", async () => {
      await testDb.connection.db
        .update(cabinets)
        .set({ lastSeenAt: new Date(), status: "playing" })
        .where(eq(cabinets.id, cabinetId));
      expect((await get("/cabinet/status")).json()).toMatchObject({ online: true, playing: true });
    });
  });

  it("caches responses server-side when enabled", async () => {
    // Shares the connection without closing it.
    const database = { ...testDb.connection, close: async () => {} };
    const cachedApp = await buildApp({ database, timezone: "Europe/Paris" });
    const first = (await get("/stats/overview", cachedApp)).json();
    await testDb.connection.db.insert(gameSessions).values({
      id: uuid(),
      cabinetId,
      gameVersion: "0.1.0",
      startedAt: new Date(),
    });
    expect((await get("/stats/overview", cachedApp)).json()).toEqual(first);
    expect((await get("/stats/overview")).json().gamesPlayed).toBe(first.gamesPlayed + 1);
    await cachedApp.close();
  });
});

describe("TtlCache", () => {
  it("reuses values until they expire and skips values it should not keep", async () => {
    const cache = new TtlCache();
    let calls = 0;
    const compute = async () => ++calls;
    expect(await cache.get("a", 60_000, compute)).toBe(1);
    expect(await cache.get("a", 60_000, compute)).toBe(1);
    expect(await cache.get("b", 0, compute)).toBe(2);
    expect(await cache.get("b", 0, compute)).toBe(3);
    expect(await cache.get("c", 60_000, compute, () => false)).toBe(4);
    expect(await cache.get("c", 60_000, compute, () => false)).toBe(5);
  });
});
