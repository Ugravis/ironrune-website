import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { gameEvents, gameSessions, levelRuns } from "../src/db/schema/index.js";
import { createTestAdmin, testAdminAuth } from "./helpers/admin.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const uuid = () => crypto.randomUUID();
const DAY = 86_400_000;

describe("admin stats API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection, adminAuth: testAdminAuth, timezone: "Europe/Paris" });
    admin = await createTestAdmin(app);
    const { db } = testDb.connection;
    const cabinetId = (await createTestCabinet(db, "borne-1")).cabinet.id;

    const game = (startedAgoMs: number, outcome: "completed" | "game_over" | null, tag: string | null, score: number) => {
      const startedAt = new Date(Date.now() - startedAgoMs);
      return {
        id: uuid(),
        cabinetId,
        gameVersion: "0.1.0",
        playerTag: tag,
        finalScore: outcome ? score : null,
        outcome,
        startedAt,
        endedAt: outcome ? new Date(startedAt.getTime() + 10 * 60_000) : null,
      };
    };
    const sessions = [
      game(60_000 * 30, "completed", "AAA", 9000),
      game(60_000 * 40, "game_over", "BBB", 3000),
      game(60_000 * 20, null, null, 0),
      game(10 * DAY, "completed", "AAA", 7000),
    ];
    await db.insert(gameSessions).values(sessions);

    const runId = uuid();
    await db.insert(levelRuns).values([
      { id: uuid(), sessionId: sessions[0]!.id, level: "mine", outcome: "cleared", durationMs: 120_000, startedAt: sessions[0]!.startedAt },
      { id: runId, sessionId: sessions[1]!.id, level: "mine", outcome: "died", durationMs: 60_000, startedAt: sessions[1]!.startedAt },
      { id: uuid(), sessionId: sessions[0]!.id, level: "forge", outcome: "cleared", durationMs: 200_000, startedAt: sessions[0]!.startedAt },
    ]);
    await db.insert(gameEvents).values([
      { id: uuid(), levelRunId: runId, tMs: 1000, type: "ability_used", payload: { ability: "magnetic_pull" } },
      { id: uuid(), levelRunId: runId, tMs: 2000, type: "ability_used", payload: { ability: "magnetic_pull" } },
      { id: uuid(), levelRunId: runId, tMs: 3000, type: "player_died", payload: { killer: "miner" } },
    ]);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  it("reports game metrics against the previous window", async () => {
    const res = await app.inject({ method: "GET", url: "/v1/admin/stats?days=7", headers: admin.headers });
    expect(res.statusCode).toBe(200);
    const stats = res.json();
    expect(stats.totals.games).toEqual({ current: 3, previous: 1 });
    expect(stats.totals.players).toEqual({ current: 2, previous: 1 });
    expect(stats.totals.completionRate).toEqual({ current: 0.5, previous: 1 });
    expect(stats.totals.avgDurationMs.current).toBe(600_000);
    expect(stats.totals.bestScore).toBe(9000);
    expect(stats.totals.playTimeMs).toBe(380_000);
    expect(stats.daily).toHaveLength(7);
    expect(stats.levels.map((l: { level: string }) => l.level)).toEqual(["mine", "forge"]);
    expect(stats.levels[0]).toMatchObject({ runs: 2, cleared: 1, died: 1, avgDurationMs: 120_000 });
    expect(stats.deaths).toEqual([{ source: "miner", deaths: 1 }]);
    expect(stats.abilities).toEqual([{ ability: "magnetic_pull", uses: 2 }]);
    expect(stats.outcomes).toContainEqual({ outcome: null, games: 1 });
    expect(stats.cabinets[0]).toMatchObject({ name: "borne-1", online: false });
  });

  it("needs an admin session", async () => {
    expect((await app.inject({ method: "GET", url: "/v1/admin/stats" })).statusCode).toBe(401);
  });
});
