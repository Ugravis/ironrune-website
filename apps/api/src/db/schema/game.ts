import type { EventType, Level, LevelRunOutcome, SessionOutcome } from "@ironrune/shared";
import { sql } from "drizzle-orm";
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { cabinets } from "./cabinets.js";

// Enum-like columns are plain text typed from the shared contract: adding a value
// (new enemy, level…) needs no migration, validation happens in the API.

export const gameSessions = pgTable(
  "game_sessions",
  {
    /** Client-generated UUID. */
    id: uuid().primaryKey(),
    cabinetId: uuid()
      .notNull()
      .references(() => cabinets.id, { onDelete: "cascade" }),
    playerTag: text().$type<string>(),
    /** Hidden by moderation (or a banned tag): kept for stats, never shown publicly. */
    tagHidden: boolean().notNull().default(false),
    finalScore: integer(),
    outcome: text().$type<SessionOutcome>(),
    gameVersion: text().notNull(),
    startedAt: timestamp({ withTimezone: true }).notNull(),
    endedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("game_sessions_leaderboard_idx")
      .on(t.finalScore.desc(), t.endedAt)
      .where(sql`${t.playerTag} is not null and ${t.finalScore} is not null`),
    index("game_sessions_started_at_idx").on(t.startedAt),
    index("game_sessions_cabinet_id_idx").on(t.cabinetId),
  ],
);

export const levelRuns = pgTable(
  "level_runs",
  {
    /** Client-generated UUID. */
    id: uuid().primaryKey(),
    sessionId: uuid()
      .notNull()
      .references(() => gameSessions.id, { onDelete: "cascade" }),
    level: text().$type<Level>().notNull(),
    outcome: text().$type<LevelRunOutcome>(),
    score: integer(),
    durationMs: integer(),
    damageDealt: integer(),
    damageTaken: integer(),
    startedAt: timestamp({ withTimezone: true }).notNull(),
    endedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index("level_runs_leaderboard_idx")
      .on(t.level, t.score.desc())
      .where(sql`${t.score} is not null`),
    index("level_runs_session_id_idx").on(t.sessionId),
    index("level_runs_started_at_idx").on(t.startedAt),
  ],
);

export const gameEvents = pgTable(
  "game_events",
  {
    /** Client-generated UUID. */
    id: uuid().primaryKey(),
    levelRunId: uuid()
      .notNull()
      .references(() => levelRuns.id, { onDelete: "cascade" }),
    tMs: integer().notNull(),
    type: text().$type<EventType>().notNull(),
    /** Event fields other than id, tMs and type. */
    payload: jsonb().$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("game_events_level_run_id_idx").on(t.levelRunId),
    index("game_events_type_idx").on(t.type),
  ],
);

export const positionSamples = pgTable(
  "position_samples",
  {
    levelRunId: uuid()
      .notNull()
      .references(() => levelRuns.id, { onDelete: "cascade" }),
    tMs: integer().notNull(),
    x: real().notNull(),
    y: real().notNull(),
    z: real().notNull(),
  },
  (t) => [primaryKey({ columns: [t.levelRunId, t.tMs] })],
);
