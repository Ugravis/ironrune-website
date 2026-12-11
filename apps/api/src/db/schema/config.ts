import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./auth.js";

/**
 * Admin overrides of the switches and balancing variables declared in
 * `GAME_CONFIG` (@ironrune/shared). Keys without a row use the registry default.
 * `version` grows on every write (max + 1): the heartbeat reports the highest one.
 */
export const gameConfig = pgTable("game_config", {
  key: text().primaryKey(),
  value: jsonb().notNull(),
  version: integer().notNull().default(1),
  updatedBy: text().references(() => users.id, { onDelete: "set null" }),
  updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
