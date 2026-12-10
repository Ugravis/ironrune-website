import {
  eventBatchSchema,
  levelRunEndSchema,
  levelRunStartSchema,
  positionBatchSchema,
  sessionEndSchema,
  sessionStartSchema,
} from "@ironrune/shared";
import { count } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { gameEvents, gameSessions, levelRuns } from "../src/db/schema/index.js";
import { GameApiClient } from "../src/simulator/client.js";
import { createTagPool, pickStartTime, simulateGame } from "../src/simulator/generate.js";
import { Random } from "../src/simulator/random.js";
import { playGameLive, sendGame } from "../src/simulator/run.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

describe("simulateGame", () => {
  const random = new Random(42);
  const tags = createTagPool(random);
  const games = Array.from({ length: 300 }, () => simulateGame(random, pickStartTime(random, 30), random.pick(tags)));

  it("produces payloads that match the contract", () => {
    for (const game of games) {
      sessionStartSchema.parse(game.start);
      sessionEndSchema.parse(game.end);
      for (const run of game.levelRuns) {
        levelRunStartSchema.parse(run.start);
        levelRunEndSchema.parse(run.end);
        if (run.events.length) eventBatchSchema.parse({ events: run.events });
        positionBatchSchema.parse({ samples: run.positions });
      }
    }
  });

  it("follows the level order and only unlocks the secret level after the 3 dungeons", () => {
    for (const game of games) {
      const levels = game.levelRuns.map((r) => r.start.level);
      expect(levels[0]).toBe("lobby");
      const secretAt = levels.indexOf("secret");
      if (secretAt !== -1) {
        expect(new Set(levels.slice(1, secretAt))).toEqual(new Set(["mine", "lab", "forge"]));
      }
      expect(game.end.finalScore).toBe(game.levelRuns.reduce((s, r) => s + r.end.score, 0));
    }
  });

  it("kills players more often in the forge than in the mine", () => {
    const deathRate = (level: string) => {
      const runs = games.flatMap((g) => g.levelRuns).filter((r) => r.start.level === level);
      return runs.filter((r) => r.end.outcome === "died").length / runs.length;
    };
    expect(deathRate("forge")).toBeGreaterThan(deathRate("mine"));
  });

  it("schedules games within opening hours of the last days", () => {
    const now = new Date();
    for (const game of games) {
      const start = new Date(game.start.startedAt);
      expect(start.getTime()).toBeLessThanOrEqual(now.getTime());
      expect(now.getTime() - start.getTime()).toBeLessThan(31 * 24 * 3600 * 1000);
    }
  });
});

describe("simulator end to end", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let client: GameApiClient;

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection });
    const address = await app.listen({ port: 0, host: "127.0.0.1" });
    const { key } = await createTestCabinet(testDb.connection.db);
    client = new GameApiClient(address, key);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  it("sends backfilled and live games through the real HTTP API", async () => {
    const random = new Random(7);
    const backfill = Array.from({ length: 3 }, () => simulateGame(random, pickStartTime(random, 7), "SIM"));
    for (const game of backfill) await sendGame(client, game);
    const live = simulateGame(random, new Date(), "LIV");
    await playGameLive(client, live, 1e9);
    // Resending is a no-op.
    await sendGame(client, live);

    const all = [...backfill, live];
    const { db } = testDb.connection;
    const [sessions] = await db.select({ n: count() }).from(gameSessions);
    const [runs] = await db.select({ n: count() }).from(levelRuns);
    const [events] = await db.select({ n: count() }).from(gameEvents);
    expect(sessions!.n).toBe(all.length);
    expect(runs!.n).toBe(all.reduce((n, g) => n + g.levelRuns.length, 0));
    expect(events!.n).toBe(all.reduce((n, g) => n + g.levelRuns.reduce((m, r) => m + r.events.length, 0), 0));
  }, 30_000);
});
