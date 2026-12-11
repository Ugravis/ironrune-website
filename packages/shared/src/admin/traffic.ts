import { z } from "zod";
import { REVIEW_LOCALES } from "../reviews.ts";

// Website traffic: public beacon (`POST /v1/analytics/pageview`) and admin report.

export const DEVICE_CLASSES = ["mobile", "tablet", "desktop"] as const;
export const deviceClassSchema = z.enum(DEVICE_CLASSES);
export type DeviceClass = z.infer<typeof deviceClassSchema>;

export const pageViewCreateSchema = z.object({
  /** Path without the locale prefix nor query string, e.g. `/leaderboard`. */
  path: z.string().startsWith("/").max(256),
  locale: z.enum(REVIEW_LOCALES),
  /** `document.referrer` on landing; only its host is kept, and only when external. */
  referrer: z.string().max(2048).optional(),
});
export type PageViewCreate = z.infer<typeof pageViewCreateSchema>;

/** Report windows, in days. */
export const ADMIN_PERIODS = [7, 30, 90] as const;
export type AdminPeriod = (typeof ADMIN_PERIODS)[number];
export const adminPeriodSchema = z.coerce
  .number()
  .refine((d): d is AdminPeriod => (ADMIN_PERIODS as readonly number[]).includes(d), "Expected 7, 30 or 90")
  .default(30);

export const periodQuerySchema = z.object({ days: adminPeriodSchema });

/** Local calendar day (`YYYY-MM-DD`, venue timezone). */
export const daySchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const trafficReportSchema = z.object({
  days: z.number().int(),
  totals: z.object({
    views: z.number().int(),
    /** Sum of daily unique visitors (the visitor hash rotates every day). */
    visits: z.number().int(),
    previousViews: z.number().int(),
    previousVisits: z.number().int(),
  }),
  daily: z.array(z.object({ day: daySchema, views: z.number().int(), visits: z.number().int() })),
  topPages: z.array(z.object({ path: z.string(), views: z.number().int(), visits: z.number().int() })),
  referrers: z.array(z.object({ host: z.string(), views: z.number().int() })),
  devices: z.array(z.object({ device: deviceClassSchema, views: z.number().int() })),
  locales: z.array(z.object({ locale: z.string(), views: z.number().int() })),
});
export type TrafficReport = z.infer<typeof trafficReportSchema>;
