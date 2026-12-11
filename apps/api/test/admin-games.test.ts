import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { gameEvents, gameSessions, levelRuns, positionSamples, reviews } from "../src/db/schema/index.js";
import { createTestAdmin, testAdminAuth } from "./helpers/admin.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const uuid = () => crypto.randomUUID();

describe("admin games API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;
  const ids = { done: uuid(), live: uuid(), mine: uuid(), forge: uuid() };

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection, adminAuth: testAdminAuth });
    admin = await createTestAdmin(app);
    const { db } = testDb.connection;
    const cabinetId = (await createTestCabinet(db, "borne-test")).cabinet.id;
    const start = new Date(Date.now() - 20 * 60_000);
    await db.insert(gameSessions).values([
      { id: ids.done, cabinetId, gameVersion: "0.2.0", playerTag: "ZED", finalScore: 4200, outcome: "game_over", startedAt: start, endedAt: new Date(start.getTime() + 600_000) },
      { id: ids.live, cabinetId, gameVersion: "0.2.0", startedAt: new Date() },
    ]);
    await db.insert(levelRuns).values([
      { id: ids.mine, sessionId: ids.done, level: "mine", outcome: "cleared", score: 3000, durationMs: 200_000, startedAt: start },
      { id: ids.forge, sessionId: ids.done, level: "forge", outcome: "died", score: 1200, durationMs: 100_000, startedAt: new Date(start.getTime() + 300_000) },
    ]);
    await db.insert(gameEvents).values([
      { id: uuid(), levelRunId: ids.mine, tMs: 500, type: "enemy_killed", payload: { enemy: "miner", ability: "basic" } },
      { id: uuid(), levelRunId: ids.forge, tMs: 900, type: "player_died", payload: { killer: "crusher" } },
    ]);
    await db.insert(positionSamples).values(
      Array.from({ length: 4000 }, (_, i) => ({ levelRunId: ids.mine, tMs: i * 100, x: i, y: 0, z: -i })),
    );
    await db.insert(reviews).values({ sessionId: ids.done, rating: 8, body: "Top", locale: "fr" });
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  const get = (url: string) => app.inject({ method: "GET", url: `/v1/admin${url}`, headers: admin.headers });

  it("lists games with filters and a summary", async () => {
    const all = (await get("/games")).json();
    expect(all.total).toBe(2);
    expect(all.items[0]).toMatchObject({ id: ids.live, outcome: null, durationMs: null });
    expect(all.items[1]).toMatchObject({ cabinet: "borne-test", levels: ["mine", "forge"], durationMs: 600_000 });
    expect(all.summary).toMatchObject({ inProgress: 1, avgScore: 4200 });

    expect((await get("/games?outcome=in_progress")).json().total).toBe(1);
    expect((await get("/games?tag=ze")).json().items.map((g: { id: string }) => g.id)).toEqual([ids.done]);
  });

  it("returns one game with runs, events, thinned path and review", async () => {
    const res = await get(`/games/${ids.done}`);
    expect(res.statusCode).toBe(200);
    const game = res.json();
    expect(game.runs.map((r: { level: string; kills: number }) => [r.level, r.kills])).toEqual([
      ["mine", 1],
      ["forge", 0],
    ]);
    expect(game.runs[0].path.length).toBeLessThanOrEqual(1500);
    expect(game.runs[0].path[1]).toEqual([3, -3]);
    expect(game.events.map((e: { type: string }) => e.type)).toEqual(["enemy_killed", "player_died"]);
    expect(game.review).toMatchObject({ rating: 4, status: "pending" });
  });

  it("answers 404 for an unknown game", async () => {
    expect((await get(`/games/${uuid()}`)).statusCode).toBe(404);
  });
});
