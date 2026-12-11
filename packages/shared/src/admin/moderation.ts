import { z } from "zod";
import { clientIdSchema, dateTimeSchema, playerTagSchema } from "../game/common.ts";
import { ratingSchema, reviewLocaleSchema } from "../reviews.ts";

// Moderation: reviews (`/v1/admin/reviews`) and player tags (`/v1/admin/tags`).

export const REVIEW_STATUSES = ["pending", "approved", "rejected"] as const;
export const reviewStatusSchema = z.enum(REVIEW_STATUSES);
export type ReviewStatus = z.infer<typeof reviewStatusSchema>;

export const PAGE_SIZE = 20;
const pageSchema = z.coerce.number().int().min(1).max(1000).default(1);

export const adminReviewsQuerySchema = z.object({
  status: z.enum([...REVIEW_STATUSES, "all"]).default("all"),
  page: pageSchema,
});
export type AdminReviewsQuery = z.infer<typeof adminReviewsQuerySchema>;

export const adminReviewSchema = z.object({
  id: z.uuid(),
  status: reviewStatusSchema,
  rating: ratingSchema,
  body: z.string(),
  locale: reviewLocaleSchema,
  /** Guest pseudonym, or null when the review is signed by a game. */
  authorName: z.string().nullable(),
  sessionId: clientIdSchema.nullable(),
  playerTag: z.string().nullable(),
  tagHidden: z.boolean(),
  createdAt: dateTimeSchema,
});
export type AdminReview = z.infer<typeof adminReviewSchema>;

export const adminReviewsResponseSchema = z.object({
  items: z.array(adminReviewSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  counts: z.record(reviewStatusSchema, z.number().int()),
  /** Mean rating of approved reviews. */
  averageRating: z.number().nullable(),
});
export type AdminReviewsResponse = z.infer<typeof adminReviewsResponseSchema>;

export const reviewModerationSchema = z.object({ status: reviewStatusSchema });

export const adminTagsQuerySchema = z.object({
  /** Tag prefix, case-insensitive. */
  q: z
    .string()
    .trim()
    .max(3)
    .transform((v) => v.toUpperCase())
    .optional(),
  hidden: z.stringbool().optional(),
  page: pageSchema,
});
export type AdminTagsQuery = z.infer<typeof adminTagsQuerySchema>;

export const adminTaggedGameSchema = z.object({
  sessionId: clientIdSchema,
  playerTag: z.string(),
  tagHidden: z.boolean(),
  banned: z.boolean(),
  finalScore: z.number().int().nullable(),
  endedAt: dateTimeSchema.nullable(),
});
export type AdminTaggedGame = z.infer<typeof adminTaggedGameSchema>;

export const adminTagsResponseSchema = z.object({
  items: z.array(adminTaggedGameSchema),
  total: z.number().int(),
  page: z.number().int(),
  pageSize: z.number().int(),
  hiddenCount: z.number().int(),
});
export type AdminTagsResponse = z.infer<typeof adminTagsResponseSchema>;

export const tagVisibilitySchema = z.object({ hidden: z.boolean() });

export const bannedTagSchema = z.object({
  tag: z.string(),
  createdBy: z.string().nullable(),
  createdAt: dateTimeSchema,
});
export const bannedTagsResponseSchema = z.object({ items: z.array(bannedTagSchema) });
export type BannedTagsResponse = z.infer<typeof bannedTagsResponseSchema>;

export const bannedTagCreateSchema = z.object({
  tag: z
    .string()
    .trim()
    .transform((v) => v.toUpperCase())
    .pipe(playerTagSchema),
});
export const bannedTagParamsSchema = z.object({ tag: playerTagSchema });
