import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { cabinets, gameSessions, levelRuns, positionSamples, reviews } from "../src/db/schema/index.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

describe("database schema", () => {
  let testDb: TestDatabase;

  beforeAll(async () => {
    testDb = await createTestDatabase();
  });

  afterAll(async () => {
    await testDb?.drop();
  });

  it("applies every migration", async () => {
    const { db } = testDb.connection;
    const rows = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
    );
    expect(rows.map((r) => r.table_name)).toEqual([
      "accounts",
      "admin_audit_log",
      "admin_invitations",
      "banned_tags",
      "cabinets",
      "game_config",
      "game_events",
      "game_sessions",
      "level_runs",
      "page_views",
      "position_samples",
      "reviews",
      "sessions",
      "users",
      "verifications",
    ]);
  });

  it("stores a game and cascades deletes from the cabinet", async () => {
    const { db } = testDb.connection;
    const [cabinet] = await db.insert(cabinets).values({ name: "test", apiKeyHash: "hash" }).returning();
    const sessionId = crypto.randomUUID();
    const levelRunId = crypto.randomUUID();
    await db.insert(gameSessions).values({
      id: sessionId,
      cabinetId: cabinet!.id,
      gameVersion: "0.1.0",
      startedAt: new Date(),
    });
    await db.insert(levelRuns).values({ id: levelRunId, sessionId, level: "mine", startedAt: new Date() });
    await db.insert(positionSamples).values({ levelRunId, tMs: 0, x: 1, y: 2, z: 3 });

    await db.delete(cabinets);
    const left = await db.select().from(positionSamples);
    expect(left).toEqual([]);
  });

  it("rejects a rating outside 1-10 half-star points", async () => {
    const { db } = testDb.connection;
    await expect(db.insert(reviews).values({ rating: 11, body: "x", locale: "fr" })).rejects.toThrow();
    await expect(db.insert(reviews).values({ rating: 0, body: "x", locale: "fr" })).rejects.toThrow();
  });
});
