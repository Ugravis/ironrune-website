import type { Review, ReviewCreate, ReviewsResponse } from "@ironrune/shared";
import { and, avg, count, desc, eq, gt, isNotNull, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { Database } from "../db/client.js";
import { getConfigValue } from "./game-config.js";
import { gameSessions, reviews } from "../db/schema/index.js";


type ReviewRow = typeof reviews.$inferSelect;

/** The DB stores half-star points (1-10); the API speaks in stars (0.5-5). */
const POINTS_PER_STAR = 2;

/** Shown in place of a tag hidden by moderation. */
const HIDDEN_AUTHOR = "???";

interface ReviewQueryRow {
  review: ReviewRow;
  playerTag: string | null;
  tagHidden: boolean | null;
  rank: number | null;
}

function toReview({ review: row, playerTag, tagHidden, rank }: ReviewQueryRow): Review {
  if (tagHidden) {
    return {
      id: row.id,
      rating: row.rating / POINTS_PER_STAR,
      body: row.body,
      locale: row.locale as Review["locale"],
      author: { type: "guest", name: HIDDEN_AUTHOR },
      createdAt: row.createdAt.toISOString(),
    };
  }
  return {
    id: row.id,
    rating: row.rating / POINTS_PER_STAR,
    body: row.body,
    locale: row.locale as Review["locale"],
    author:
      row.sessionId && playerTag
        ? { type: "player", playerTag, sessionId: row.sessionId, rank }
        : { type: "guest", name: row.authorName ?? "" },
    createdAt: row.createdAt.toISOString(),
  };
}

/**
 * Reviews with the linked game's tag and all-time global rank (same rule as
 * `GET /v1/sessions/:id`: ended, tagged games ranked by final score).
 */
function selectReviews(db: Database, where: SQL) {
  const other = alias(gameSessions, "other");
  const above = db
    .select({ n: count() })
    .from(other)
    .where(
      and(
        isNotNull(other.playerTag),
        eq(other.tagHidden, false),
        isNotNull(other.endedAt),
        gt(other.finalScore, gameSessions.finalScore),
      ),
    );
  const rank = sql<number | null>`case
    when ${gameSessions.endedAt} is not null and ${gameSessions.finalScore} is not null
    then (${above}) + 1
  end`.mapWith((v) => (v === null ? null : Number(v)));

  return db
    .select({ review: reviews, playerTag: gameSessions.playerTag, tagHidden: gameSessions.tagHidden, rank })
    .from(reviews)
    .leftJoin(gameSessions, eq(gameSessions.id, reviews.sessionId))
    .where(where);
}

export async function listReviews(db: Database, limit: number): Promise<ReviewsResponse> {
  const approved = eq(reviews.status, "approved");
  const [rows, [stats]] = await Promise.all([
    selectReviews(db, approved).orderBy(desc(reviews.createdAt)).limit(limit),
    db.select({ total: count(), average: avg(reviews.rating) }).from(reviews).where(approved),
  ]);

  return {
    total: stats?.total ?? 0,
    averageRating: stats?.average ? Math.round((Number(stats.average) / POINTS_PER_STAR) * 10) / 10 : null,
    items: rows.map(toReview),
  };
}

export type CreateReviewResult =
  | { ok: true; review: Review }
  | { ok: false; error: "unknown_session" | "author_required" | "already_reviewed" };

export async function createReview(db: Database, input: ReviewCreate): Promise<CreateReviewResult> {
  let playerTag: string | null = null;
  if (input.sessionId) {
    const [session] = await db
      .select({ playerTag: gameSessions.playerTag })
      .from(gameSessions)
      .where(eq(gameSessions.id, input.sessionId));
    if (!session) return { ok: false, error: "unknown_session" };
    playerTag = session.playerTag;
  }
  // A tagged game signs the review; otherwise a pseudonym is needed.
  if (!playerTag && !input.authorName) return { ok: false, error: "author_required" };

  const [row] = await db
    .insert(reviews)
    .values({
      sessionId: input.sessionId ?? null,
      authorName: playerTag ? null : input.authorName,
      rating: input.rating * POINTS_PER_STAR,
      body: input.body,
      locale: input.locale,
      // Live at once unless the admin turned pre-moderation on.
      status: (await getConfigValue(db, "site.reviews.premoderation")) === true ? "pending" : "approved",
    })
    .onConflictDoNothing()
    .returning({ id: reviews.id });
  if (!row) return { ok: false, error: "already_reviewed" };

  const [created] = await selectReviews(db, eq(reviews.id, row.id));
  return { ok: true, review: toReview(created!) };
}
