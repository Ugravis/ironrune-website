import { configDefaults, MAX_EVENTS_PER_BATCH } from "@ironrune/shared";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { cabinets, gameConfig, gameEvents, gameSessions, levelRuns, positionSamples } from "../src/db/schema/index.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const AT = "2026-12-10T14:00:00.000Z";
const uuid = () => crypto.randomUUID();

describe("game ingestion", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let headers: Record<string, string>;
  let otherHeaders: Record<string, string>;
  let cabinetId: string;

  const send = (method: "POST" | "PATCH" | "GET", url: string, payload?: object, h = headers) =>
    app.inject({ method, url: `/v1/game${url}`, payload, headers: h });

  async function startSession(id = uuid()) {
    await send("POST", "/sessions", { id, gameVersion: "0.1.0", startedAt: AT });
    return id;
  }

  async function startLevelRun(sessionId: string, id = uuid()) {
    await send("POST", `/sessions/${sessionId}/levels`, { id, level: "mine", startedAt: AT });
    return id;
  }

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection });
    const main = await createTestCabinet(testDb.connection.db, "main");
    const other = await createTestCabinet(testDb.connection.db, "other");
    headers = main.headers;
    otherHeaders = other.headers;
    cabinetId = main.cabinet.id;
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  describe("sessions", () => {
    it("starts a session once, then is a no-op", async () => {
      const id = uuid();
      const payload = { id, gameVersion: "0.1.0", startedAt: AT };
      const first = await send("POST", "/sessions", payload);
      expect(first.statusCode).toBe(200);
      expect(first.json()).toEqual({ id, created: true });

      const again = await send("POST", "/sessions", payload);
      expect(again.statusCode).toBe(200);
      expect(again.json()).toEqual({ id, created: false });

      const [row] = await testDb.connection.db.select().from(gameSessions).where(eq(gameSessions.id, id));
      expect(row).toMatchObject({ cabinetId, gameVersion: "0.1.0", startedAt: new Date(AT) });
    });

    it("ends a session once and keeps the first end", async () => {
      const id = await startSession();
      const end = { playerTag: "ULY", finalScore: 9000, outcome: "game_over", endedAt: AT };
      expect((await send("PATCH", `/sessions/${id}`, end)).json()).toEqual({ id, created: true });
      const again = await send("PATCH", `/sessions/${id}`, { ...end, finalScore: 1 });
      expect(again.json()).toEqual({ id, created: false });

      const [row] = await testDb.connection.db.select().from(gameSessions).where(eq(gameSessions.id, id));
      expect(row).toMatchObject({ playerTag: "ULY", finalScore: 9000, outcome: "game_over" });
    });

    it("returns 404 for an unknown session or one from another cabinet", async () => {
      const end = { playerTag: null, finalScore: 0, outcome: "abandoned", endedAt: AT };
      expect((await send("PATCH", `/sessions/${uuid()}`, end)).statusCode).toBe(404);
      const id = await startSession();
      expect((await send("PATCH", `/sessions/${id}`, end, otherHeaders)).statusCode).toBe(404);
    });

    it("rejects an invalid payload with 400", async () => {
      const res = await send("POST", "/sessions", { id: "nope", gameVersion: "0.1.0", startedAt: AT });
      expect(res.statusCode).toBe(400);
      expect(res.json()).toMatchObject({ statusCode: 400, error: "Bad Request" });
    });
  });

  describe("level runs", () => {
    it("starts and ends a level run idempotently", async () => {
      const sessionId = await startSession();
      const id = uuid();
      const start = { id, level: "forge", startedAt: AT };
      expect((await send("POST", `/sessions/${sessionId}/levels`, start)).json()).toEqual({ id, created: true });
      expect((await send("POST", `/sessions/${sessionId}/levels`, start)).json()).toEqual({ id, created: false });

      const end = { outcome: "died", score: 300, durationMs: 60_000, damageDealt: 50, damageTaken: 100, endedAt: AT };
      expect((await send("PATCH", `/level-runs/${id}`, end)).json()).toEqual({ id, created: true });
      expect((await send("PATCH", `/level-runs/${id}`, end)).json()).toEqual({ id, created: false });

      const [row] = await testDb.connection.db.select().from(levelRuns).where(eq(levelRuns.id, id));
      expect(row).toMatchObject({ level: "forge", outcome: "died", score: 300, durationMs: 60_000 });
    });

    it("returns 404 when the session or level run is unknown or foreign", async () => {
      const start = { id: uuid(), level: "mine", startedAt: AT };
      expect((await send("POST", `/sessions/${uuid()}/levels`, start)).statusCode).toBe(404);

      const levelRunId = await startLevelRun(await startSession());
      const end = { outcome: "cleared", score: 1, durationMs: 1, damageDealt: 0, damageTaken: 0, endedAt: AT };
      expect((await send("PATCH", `/level-runs/${uuid()}`, end)).statusCode).toBe(404);
      expect((await send("PATCH", `/level-runs/${levelRunId}`, end, otherHeaders)).statusCode).toBe(404);
    });
  });

  describe("batches", () => {
    it("stores events with their payload and skips duplicates", async () => {
      const levelRunId = await startLevelRun(await startSession());
      const kill = { id: uuid(), tMs: 100, type: "enemy_killed", enemy: "miner", ability: "basic", position: { x: 1, y: 2, z: 3 } };
      const zone = { id: uuid(), tMs: 50, type: "zone_entered", zone: "quarry" };

      const first = await send("POST", `/level-runs/${levelRunId}/events`, { events: [kill, zone] });
      expect(first.json()).toEqual({ received: 2, inserted: 2 });
      const retry = await send("POST", `/level-runs/${levelRunId}/events`, { events: [kill, zone, kill] });
      expect(retry.json()).toEqual({ received: 3, inserted: 0 });

      const [row] = await testDb.connection.db.select().from(gameEvents).where(eq(gameEvents.id, kill.id));
      expect(row).toMatchObject({
        levelRunId,
        tMs: 100,
        type: "enemy_killed",
        payload: { enemy: "miner", ability: "basic", position: { x: 1, y: 2, z: 3 } },
      });
    });

    it("stores positions keyed by tMs", async () => {
      const levelRunId = await startLevelRun(await startSession());
      const samples = [
        { tMs: 0, x: 0, y: 0, z: 0 },
        { tMs: 1000, x: 1, y: 0, z: 1 },
      ];
      expect((await send("POST", `/level-runs/${levelRunId}/positions`, { samples })).json()).toEqual({
        received: 2,
        inserted: 2,
      });
      expect((await send("POST", `/level-runs/${levelRunId}/positions`, { samples })).json()).toEqual({
        received: 2,
        inserted: 0,
      });
      const rows = await testDb.connection.db
        .select()
        .from(positionSamples)
        .where(eq(positionSamples.levelRunId, levelRunId));
      expect(rows).toHaveLength(2);
    });

    it("rejects oversized batches and unknown level runs", async () => {
      const levelRunId = await startLevelRun(await startSession());
      const events = Array.from({ length: MAX_EVENTS_PER_BATCH + 1 }, (_, i) => ({
        id: uuid(),
        tMs: i,
        type: "ability_used",
        ability: "basic",
      }));
      expect((await send("POST", `/level-runs/${levelRunId}/events`, { events })).statusCode).toBe(400);
      const one = { events: events.slice(0, 1) };
      expect((await send("POST", `/level-runs/${uuid()}/events`, one)).statusCode).toBe(404);
      expect((await send("POST", `/level-runs/${levelRunId}/events`, one, otherHeaders)).statusCode).toBe(404);
    });
  });

  // A 500 is retried forever by the cabinet: a value the database cannot store must be a 400.
  describe("values the database cannot store", () => {
    it("refuses integers over 32 bits", async () => {
      const sessionId = await startSession();
      const end = { playerTag: "ULY", finalScore: 2 ** 31, outcome: "game_over", endedAt: AT };
      const res = await send("PATCH", `/sessions/${sessionId}`, end);
      expect(res.statusCode).toBe(400);
      expect(res.json().message).toContain("finalScore");
      expect((await send("PATCH", `/sessions/${sessionId}`, { ...end, finalScore: 2 ** 31 - 1 })).statusCode).toBe(200);
    });

    it("refuses NUL characters and out-of-range coordinates", async () => {
      const levelRunId = await startLevelRun(await startSession());
      const events = [{ id: uuid(), tMs: 0, type: "zone_entered", zone: "a\u0000b" }];
      expect((await send("POST", `/level-runs/${levelRunId}/events`, { events })).statusCode).toBe(400);
      const samples = [{ tMs: 0, x: 1e39, y: 0, z: 0 }];
      const res = await send("POST", `/level-runs/${levelRunId}/positions`, { samples });
      expect(res.statusCode).toBe(400);
      expect(res.json()).toMatchObject({ statusCode: 400, error: "Bad Request" });
    });
  });

  describe("cabinet", () => {
    it("serves the game config", async () => {
      expect((await send("GET", "/config")).json()).toEqual({ version: 0, values: configDefaults() });
      await testDb.connection.db.insert(gameConfig).values([
        { key: "level.secret.enabled", value: false, version: 2 },
        { key: "player.maxHp", value: 100, version: 5 },
      ]);
      expect((await send("GET", "/config")).json()).toEqual({
        version: 5,
        values: { ...configDefaults(), "level.secret.enabled": false, "player.maxHp": 100 },
      });
    });

    it("records heartbeats", async () => {
      const sessionId = uuid();
      const res = await send("POST", "/heartbeat", { status: "playing", sessionId, gameVersion: "0.1.0" });
      expect(res.statusCode).toBe(200);
      expect(res.json()).toMatchObject({ configVersion: expect.any(Number), serverTime: expect.any(String) });

      const [row] = await testDb.connection.db.select().from(cabinets).where(eq(cabinets.id, cabinetId));
      expect(row).toMatchObject({ status: "playing", currentSessionId: sessionId });

      await send("POST", "/heartbeat", { status: "idle", sessionId: null, gameVersion: "0.1.0" });
      const [idle] = await testDb.connection.db.select().from(cabinets).where(eq(cabinets.id, cabinetId));
      expect(idle).toMatchObject({ status: "idle", currentSessionId: null });
    });
  });
});
