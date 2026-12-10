import { sql } from "drizzle-orm";
import { check, index, pgTable, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { gameSessions } from "./game.js";

export type ReviewStatus = "pending" | "approved" | "rejected";

export const reviews = pgTable(
  "reviews",
  {
    id: uuid().primaryKey().defaultRandom(),
    /** Set when the review comes from the end-of-game QR code. */
    sessionId: uuid().references(() => gameSessions.id, { onDelete: "set null" }),
    rating: smallint().notNull(),
    body: text().notNull(),
    locale: text().notNull(),
    status: text().$type<ReviewStatus>().notNull().default("pending"),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check("reviews_rating_check", sql`${t.rating} between 1 and 5`),
    index("reviews_status_created_at_idx").on(t.status, t.createdAt),
  ],
);
