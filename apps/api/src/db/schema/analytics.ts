import type { DeviceClass } from "@ironrune/shared";
import { bigserial, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";

/**
 * Website page views, collected by our own beacon (no third-party tracker, no cookie).
 * `visitorHash` is a salted hash of IP + user agent whose salt changes every day:
 * it counts unique daily visitors but cannot follow anyone across days.
 */
export const pageViews = pgTable(
  "page_views",
  {
    id: bigserial({ mode: "number" }).primaryKey(),
    path: text().notNull(),
    locale: text().notNull(),
    /** Host of an external referrer only (no full URL, no query string). */
    referrerHost: text(),
    device: text().$type<DeviceClass>().notNull(),
    visitorHash: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("page_views_created_at_idx").on(t.createdAt)],
);
