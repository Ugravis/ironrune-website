import { pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { users } from "./auth.js";

/** Player tags refused by moderation: games ending with one get `tag_hidden`. */
export const bannedTags = pgTable("banned_tags", {
  tag: text().primaryKey(),
  createdBy: text().references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
});
