import {
  type BossHp,
  bossHpFrom,
  bossHpSchema,
  cabinetStatusResponseSchema,
  type CabinetStatusResponse,
  leaderboardResponseSchema,
  reviewsResponseSchema,
  type ReviewsResponse,
  type LeaderboardQuery,
  type LeaderboardResponse,
  sessionSummarySchema,
  type SessionSummary,
  siteFeaturesSchema,
  type SiteFeatures,
  statsOverviewSchema,
  type StatsOverview,
} from "@ironrune/shared";
import { connection } from "next/server";
import { cache } from "react";
import type { z } from "zod";
import { env } from "@/env";

/**
 * Server-side base URL: inside Docker the browser URL (localhost) does not
 * reach the API container, so `API_INTERNAL_URL` can override it.
 */
export const serverApiUrl = process.env.API_INTERNAL_URL ?? env.NEXT_PUBLIC_API_URL;

/** `null` when the API cannot be reached or answers with an unexpected body. */
async function getJson<T>(path: string, schema: z.ZodType<T>): Promise<T | null> {
  // Always fetch at request time: the API caches on its side, and the build must not depend on it.
  await connection();
  try {
    const res = await fetch(`${serverApiUrl}/v1${path}`);
    if (!res.ok) return null;
    const parsed = schema.safeParse(await res.json());
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function getLeaderboard(query: Partial<LeaderboardQuery>): Promise<LeaderboardResponse | null> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  return getJson(`/leaderboard?${params}`, leaderboardResponseSchema);
}

export function getStatsOverview(): Promise<StatsOverview | null> {
  return getJson("/stats/overview", statsOverviewSchema);
}

export function getCabinetStatus(): Promise<CabinetStatusResponse | null> {
  return getJson("/cabinet/status", cabinetStatusResponseSchema);
}

/** `null` when the session does not exist (or the API is down). */
export function getSessionSummary(id: string): Promise<SessionSummary | null> {
  return getJson(`/sessions/${encodeURIComponent(id)}`, sessionSummarySchema);
}

export function getReviews(limit: number): Promise<ReviewsResponse | null> {
  return getJson(`/reviews?limit=${limit}`, reviewsResponseSchema);
}

/** Boss HP set in the admin (Balancing), the defaults when the API is down. Read once per request. */
export const getBossHp = cache(async (): Promise<BossHp> => (await getJson("/bosses/hp", bossHpSchema)) ?? bossHpFrom());

export function getSiteFeatures(): Promise<SiteFeatures | null> {
  return getJson("/features", siteFeaturesSchema);
}
