import { describe, expect, it } from "vitest";
import {
  eventBatchSchema,
  gameConfigResponseSchema,
  heartbeatSchema,
  levelRunEndSchema,
  levelRunStartSchema,
  MAX_EVENTS_PER_BATCH,
  MAX_POSITIONS_PER_BATCH,
  playerTagSchema,
  positionBatchSchema,
  sessionEndSchema,
  sessionStartSchema,
} from "./index.ts";

const ID = "3f2b8c1e-6a4d-4e2f-9b7a-1c2d3e4f5a6b";
const OTHER_ID = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
const AT = "2026-12-10T14:03:00.000Z";

describe("playerTagSchema", () => {
  it.each(["ABC", "ZZZ"])("accepts %s", (tag) => {
    expect(playerTagSchema.safeParse(tag).success).toBe(true);
  });

  it.each(["AB", "ABCD", "abc", "A1C", "ÉTÉ", ""])("rejects %j", (tag) => {
    expect(playerTagSchema.safeParse(tag).success).toBe(false);
  });
});

describe("sessionStartSchema", () => {
  it("accepts a valid start", () => {
    expect(sessionStartSchema.parse({ id: ID, gameVersion: "0.1.0", startedAt: AT })).toEqual({
      id: ID,
      gameVersion: "0.1.0",
      startedAt: AT,
    });
  });

  it("accepts a timezone offset", () => {
    const res = sessionStartSchema.safeParse({ id: ID, gameVersion: "0.1.0", startedAt: "2026-12-10T15:03:00+01:00" });
    expect(res.success).toBe(true);
  });

  it.each([
    { id: "not-a-uuid", gameVersion: "0.1.0", startedAt: AT },
    { id: ID, gameVersion: "", startedAt: AT },
    { id: ID, gameVersion: "0.1.0", startedAt: "2026-12-10" },
    { id: ID, gameVersion: "0.1.0" },
  ])("rejects %j", (payload) => {
    expect(sessionStartSchema.safeParse(payload).success).toBe(false);
  });
});

describe("sessionEndSchema", () => {
  const valid = { playerTag: "ULY", finalScore: 12_500, outcome: "game_over", endedAt: AT };

  it("accepts a valid end, with or without tag", () => {
    expect(sessionEndSchema.safeParse(valid).success).toBe(true);
    expect(sessionEndSchema.safeParse({ ...valid, playerTag: null, outcome: "abandoned" }).success).toBe(true);
  });

  it.each([
    { ...valid, playerTag: "ul" },
    { ...valid, finalScore: -1 },
    { ...valid, finalScore: 1.5 },
    { ...valid, outcome: "won" },
  ])("rejects %j", (payload) => {
    expect(sessionEndSchema.safeParse(payload).success).toBe(false);
  });
});

describe("level runs", () => {
  it("accepts a start in a known level and rejects an unknown level", () => {
    expect(levelRunStartSchema.safeParse({ id: ID, level: "forge", startedAt: AT }).success).toBe(true);
    expect(levelRunStartSchema.safeParse({ id: ID, level: "moon", startedAt: AT }).success).toBe(false);
  });

  it("validates an end", () => {
    const end = { outcome: "died", score: 800, durationMs: 95_000, damageDealt: 420, damageTaken: 100, endedAt: AT };
    expect(levelRunEndSchema.safeParse(end).success).toBe(true);
    expect(levelRunEndSchema.safeParse({ ...end, outcome: "won" }).success).toBe(false);
    expect(levelRunEndSchema.safeParse({ ...end, durationMs: -5 }).success).toBe(false);
  });
});

describe("eventBatchSchema", () => {
  it("accepts every event type", () => {
    const batch = {
      events: [
        { id: ID, tMs: 0, type: "zone_entered", zone: "dump" },
        { id: ID, tMs: 10, type: "enemy_killed", enemy: "carrier", ability: "magnetic_push", position: { x: 1, y: 0, z: -2.5 } },
        { id: ID, tMs: 20, type: "enemy_killed", enemy: "war_robot", ability: "ultimate" },
        { id: ID, tMs: 30, type: "player_hit", source: "environment", damage: 10, hpLeft: 90 },
        { id: ID, tMs: 40, type: "player_died", killer: "founder" },
        { id: ID, tMs: 50, type: "ability_used", ability: "magnetic_pull" },
        { id: ID, tMs: 60, type: "object_thrown", object: "crate", enemiesHit: 2 },
        { id: OTHER_ID, tMs: 70, type: "boss_phase", boss: "proto_skormr", phase: 2 },
      ],
    };
    expect(eventBatchSchema.safeParse(batch).success).toBe(true);
  });

  it.each([
    { id: ID, tMs: 0, type: "teleported" },
    { id: ID, tMs: 0, type: "enemy_killed", enemy: "dragon", ability: "basic" },
    { id: ID, tMs: 0, type: "enemy_killed", enemy: "miner" },
    { id: ID, tMs: -1, type: "ability_used", ability: "basic" },
    { id: ID, tMs: 0, type: "player_hit", source: "miner", damage: 0, hpLeft: 10 },
    { id: ID, tMs: 0, type: "boss_phase", boss: "miner", phase: 1 },
    { id: ID, tMs: 0, type: "zone_entered", zone: "" },
  ])("rejects %j", (event) => {
    expect(eventBatchSchema.safeParse({ events: [event] }).success).toBe(false);
  });

  it("rejects empty and oversized batches", () => {
    const event = { id: ID, tMs: 0, type: "ability_used", ability: "basic" };
    expect(eventBatchSchema.safeParse({ events: [] }).success).toBe(false);
    expect(eventBatchSchema.safeParse({ events: Array(MAX_EVENTS_PER_BATCH + 1).fill(event) }).success).toBe(false);
  });
});

describe("positionBatchSchema", () => {
  it("accepts samples and enforces the batch limit", () => {
    const sample = { tMs: 1000, x: 1, y: 2, z: 3 };
    expect(positionBatchSchema.safeParse({ samples: [sample] }).success).toBe(true);
    expect(positionBatchSchema.safeParse({ samples: [{ ...sample, x: "1" }] }).success).toBe(false);
    expect(
      positionBatchSchema.safeParse({ samples: Array(MAX_POSITIONS_PER_BATCH + 1).fill(sample) }).success,
    ).toBe(false);
  });
});

describe("cabinet payloads", () => {
  it("validates a heartbeat", () => {
    expect(heartbeatSchema.safeParse({ status: "playing", sessionId: ID, gameVersion: "0.1.0" }).success).toBe(true);
    expect(heartbeatSchema.safeParse({ status: "idle", sessionId: null, gameVersion: "0.1.0" }).success).toBe(true);
    expect(heartbeatSchema.safeParse({ status: "busy", sessionId: null, gameVersion: "0.1.0" }).success).toBe(false);
  });

  it("validates a config response with JSON values", () => {
    const config = { version: 3, values: { "level.secret.enabled": false, "player.maxHp": 100, "boss.phases": [1, 2] } };
    expect(gameConfigResponseSchema.safeParse(config).success).toBe(true);
    expect(gameConfigResponseSchema.safeParse({ version: -1, values: {} }).success).toBe(false);
  });
});
