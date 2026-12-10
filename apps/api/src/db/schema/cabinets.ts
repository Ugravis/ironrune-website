import type { CabinetStatus } from "@ironrune/shared";
import { pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const cabinets = pgTable("cabinets", {
  id: uuid().primaryKey().defaultRandom(),
  name: text().notNull().unique(),
  /** SHA-256 (hex) of the cabinet API key: the key itself is never stored. */
  apiKeyHash: text().notNull().unique(),
  lastSeenAt: timestamp({ withTimezone: true }),
  /** Last status reported by the heartbeat. */
  status: text().$type<CabinetStatus>().notNull().default("idle"),
  currentSessionId: uuid(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
