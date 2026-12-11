import {
  type AdminReviewsQuery,
  type AdminReviewsResponse,
  type AdminTagsQuery,
  type AdminTagsResponse,
  type BannedTagsResponse,
  PAGE_SIZE,
  REVIEW_STATUSES,
  type ReviewStatus,
} from "@ironrune/shared";
import { and, avg, count, desc, eq, isNotNull, like, sql, type SQL } from "drizzle-orm";
import type { Database } from "../../db/client.js";
import { bannedTags, gameSessions, reviews, users } from "../../db/schema/index.js";

const POINTS_PER_STAR = 2;

export async function listAdminReviews(db: Database, query: AdminReviewsQuery): Promise<AdminReviewsResponse> {
  const where = query.status === "all" ? undefined : eq(reviews.status, query.status);
  const [rows, [total], counts, [stats]] = await Promise.all([
    db
      .select({ review: reviews, playerTag: gameSessions.playerTag, tagHidden: gameSessions.tagHidden })
      .from(reviews)
      .leftJoin(gameSessions, eq(gameSessions.id, reviews.sessionId))
      .where(where)
      .orderBy(desc(reviews.createdAt))
      .limit(PAGE_SIZE)
      .offset((query.page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(reviews).where(where),
    db.select({ status: reviews.status, n: count() }).from(reviews).groupBy(reviews.status),
    db.select({ average: avg(reviews.rating) }).from(reviews).where(eq(reviews.status, "approved")),
  ]);
  const byStatus = new Map(counts.map((row) => [row.status, row.n]));

  return {
    items: rows.map(({ review, playerTag, tagHidden }) => ({
      id: review.id,
      status: review.status,
      rating: review.rating / POINTS_PER_STAR,
      body: review.body,
      locale: review.locale as "fr" | "en",
      authorName: review.authorName,
      sessionId: review.sessionId,
      playerTag,
      tagHidden: tagHidden ?? false,
      createdAt: review.createdAt.toISOString(),
    })),
    total: total?.n ?? 0,
    page: query.page,
    pageSize: PAGE_SIZE,
    counts: Object.fromEntries(REVIEW_STATUSES.map((s) => [s, byStatus.get(s) ?? 0])) as Record<ReviewStatus, number>,
    averageRating: stats?.average ? Math.round((Number(stats.average) / POINTS_PER_STAR) * 10) / 10 : null,
  };
}

export async function setReviewStatus(db: Database, id: string, status: ReviewStatus): Promise<boolean> {
  const rows = await db.update(reviews).set({ status }).where(eq(reviews.id, id)).returning({ id: reviews.id });
  return rows.length > 0;
}

export async function deleteReview(db: Database, id: string): Promise<boolean> {
  const rows = await db.delete(reviews).where(eq(reviews.id, id)).returning({ id: reviews.id });
  return rows.length > 0;
}

const banned = sql<boolean>`exists (select 1 from ${bannedTags} where ${bannedTags.tag} = ${gameSessions.playerTag})`;

export async function listTaggedGames(db: Database, query: AdminTagsQuery): Promise<AdminTagsResponse> {
  const filters: SQL[] = [isNotNull(gameSessions.playerTag)];
  if (query.q) filters.push(like(gameSessions.playerTag, `${query.q}%`));
  if (query.hidden !== undefined) filters.push(eq(gameSessions.tagHidden, query.hidden));
  const where = and(...filters);

  const [rows, [total], [hidden]] = await Promise.all([
    db
      .select({
        sessionId: gameSessions.id,
        playerTag: gameSessions.playerTag,
        tagHidden: gameSessions.tagHidden,
        banned,
        finalScore: gameSessions.finalScore,
        endedAt: gameSessions.endedAt,
      })
      .from(gameSessions)
      .where(where)
      .orderBy(sql`${gameSessions.endedAt} desc nulls last`, desc(gameSessions.startedAt))
      .limit(PAGE_SIZE)
      .offset((query.page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(gameSessions).where(where),
    db.select({ n: count() }).from(gameSessions).where(eq(gameSessions.tagHidden, true)),
  ]);

  return {
    items: rows.map((row) => ({
      ...row,
      playerTag: row.playerTag!,
      endedAt: row.endedAt?.toISOString() ?? null,
    })),
    total: total?.n ?? 0,
    page: query.page,
    pageSize: PAGE_SIZE,
    hiddenCount: hidden?.n ?? 0,
  };
}

export async function setTagHidden(db: Database, sessionId: string, hidden: boolean): Promise<boolean> {
  const rows = await db
    .update(gameSessions)
    .set({ tagHidden: hidden })
    .where(and(eq(gameSessions.id, sessionId), isNotNull(gameSessions.playerTag)))
    .returning({ id: gameSessions.id });
  return rows.length > 0;
}

export async function listBannedTags(db: Database): Promise<BannedTagsResponse> {
  const rows = await db
    .select({ tag: bannedTags.tag, createdBy: users.name, createdAt: bannedTags.createdAt })
    .from(bannedTags)
    .leftJoin(users, eq(users.id, bannedTags.createdBy))
    .orderBy(bannedTags.tag);
  return { items: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })) };
}

/** Bans a tag and hides every game already played under it. */
export async function banTag(db: Database, tag: string, adminId: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.insert(bannedTags).values({ tag, createdBy: adminId }).onConflictDoNothing();
    await tx.update(gameSessions).set({ tagHidden: true }).where(eq(gameSessions.playerTag, tag));
  });
}

/** Lifts a ban: games under the tag become visible again (manual hides included). */
export async function unbanTag(db: Database, tag: string): Promise<boolean> {
  return db.transaction(async (tx) => {
    const rows = await tx.delete(bannedTags).where(eq(bannedTags.tag, tag)).returning({ tag: bannedTags.tag });
    if (rows.length === 0) return false;
    await tx.update(gameSessions).set({ tagHidden: false }).where(eq(gameSessions.playerTag, tag));
    return true;
  });
}
