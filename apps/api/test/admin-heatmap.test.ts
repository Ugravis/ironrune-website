import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { gameEvents, gameSessions, levelRuns, positionSamples } from "../src/db/schema/index.js";
import { createTestAdmin, testAdminAuth } from "./helpers/admin.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const uuid = () => crypto.randomUUID();

describe("admin heatmap API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection, adminAuth: testAdminAuth });
    admin = await createTestAdmin(app);
    const { db } = testDb.connection;
    const cabinetId = (await createTestCabinet(db)).cabinet.id;
    const now = new Date();
    const old = new Date(Date.now() - 200 * 86_400_000);
    const sessions = [uuid(), uuid(), uuid()];
    await db.insert(gameSessions).values(sessions.map((id, i) => ({ id, cabinetId, gameVersion: "0.1.0", startedAt: i === 2 ? old : now })));
    const runs = [uuid(), uuid(), uuid(), uuid()];
    await db.insert(levelRuns).values([
      { id: runs[0]!, sessionId: sessions[0]!, level: "mine", startedAt: now },
      { id: runs[1]!, sessionId: sessions[1]!, level: "mine", startedAt: now },
      { id: runs[2]!, sessionId: sessions[1]!, level: "forge", startedAt: now },
      { id: runs[3]!, sessionId: sessions[2]!, level: "mine", startedAt: old },
    ]);
    // Two players walk the same 0..100 line along x on the mine; others must not count.
    const walk = (levelRunId: string, z: number) =>
      Array.from({ length: 101 }, (_, i) => ({ levelRunId, tMs: i * 1000, x: i, y: 0, z }));
    await db.insert(positionSamples).values([...walk(runs[0]!, 0), ...walk(runs[1]!, 0), ...walk(runs[2]!, 50), ...walk(runs[3]!, 50)]);
    await db.insert(gameEvents).values([
      { id: uuid(), levelRunId: runs[0]!, tMs: 10, type: "player_died", payload: { killer: "miner", position: { x: 99, y: 0, z: 0 } } },
      { id: uuid(), levelRunId: runs[1]!, tMs: 10, type: "player_died", payload: { killer: "miner" } },
      { id: uuid(), levelRunId: runs[1]!, tMs: 20, type: "enemy_killed", payload: { enemy: "miner", ability: "basic", position: { x: 0, y: 0, z: 0 } } },
    ]);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  const get = (query: string) => app.inject({ method: "GET", url: `/v1/admin/heatmap?${query}`, headers: admin.headers });

  it("aggregates the presence of every run of the level and period", async () => {
    const map = (await get("level=mine&days=30")).json();
    expect(map).toMatchObject({ level: "mine", layer: "presence", runs: 2, rows: 1 });
    expect(map.bounds.minZ).toBe(0);
    expect(map.bounds.maxZ).toBe(0);
    expect(map.cols).toBe(64);
    // Trimmed ends drop the first and last sample of the line; both runs add up per cell.
    expect(map.cells.every(([, row]: number[]) => row === 0)).toBe(true);
    expect(map.maxCount).toBeGreaterThanOrEqual(2);
    expect(map.points).toBeGreaterThan(190);
    expect(map.points).toBeLessThanOrEqual(202);
  });

  it("bins death and kill positions on the same grid, skipping events without one", async () => {
    const deaths = (await get("level=mine&layer=deaths")).json();
    expect(deaths.points).toBe(1);
    expect(deaths.cells[0][0]).toBe(deaths.cols - 1);
    const kills = (await get("level=mine&layer=kills")).json();
    expect(kills.points).toBe(1);
  });

  it("is empty for a level without samples", async () => {
    const map = (await get("level=secret")).json();
    expect(map).toMatchObject({ runs: 0, bounds: null, cells: [], points: 0 });
  });

  it("validates the level", async () => {
    expect((await get("level=moon")).statusCode).toBe(400);
  });
});
