import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/** Feature flags and balancing variables served to the cabinet. */
export const gameConfig = pgTable("game_config", {
  key: text().primaryKey(),
  value: jsonb().notNull(),
  version: integer().notNull().default(1),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
