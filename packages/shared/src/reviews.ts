import { z } from "zod";
import { clientIdSchema, dateTimeSchema, playerTagSchema } from "./game/common.ts";

// Player reviews (`/v1/reviews`, no auth), written from the website or the end-of-game QR code.

/** Stars, in half steps: 0.5 to 5. */
export const ratingSchema = z.number().min(0.5).max(5).multipleOf(0.5);

export const REVIEW_LOCALES = ["fr", "en"] as const;
export const reviewLocaleSchema = z.enum(REVIEW_LOCALES);

export const REVIEW_BODY_MAX = 1000;
export const AUTHOR_NAME_MAX = 24;

/** `POST /v1/reviews` */
export const reviewCreateSchema = z.object({
  rating: ratingSchema,
  body: z.string().trim().min(3).max(REVIEW_BODY_MAX),
  locale: reviewLocaleSchema,
  /** The game being reviewed (QR code): the review is then signed with its player tag. */
  sessionId: clientIdSchema.optional(),
  /** Required unless the linked game has a player tag. */
  authorName: z.string().trim().min(2).max(AUTHOR_NAME_MAX).optional(),
  /** Honeypot: hidden field, must stay empty. */
  website: z.string().max(0).optional(),
});
export type ReviewCreate = z.infer<typeof reviewCreateSchema>;

export const reviewAuthorSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("player"),
    playerTag: playerTagSchema,
    sessionId: clientIdSchema,
    /** All-time global rank of the game, null while it runs. */
    rank: z.number().int().positive().nullable(),
  }),
  z.object({ type: z.literal("guest"), name: z.string() }),
]);
export type ReviewAuthor = z.infer<typeof reviewAuthorSchema>;

export const reviewSchema = z.object({
  id: z.uuid(),
  rating: ratingSchema,
  body: z.string(),
  locale: reviewLocaleSchema,
  author: reviewAuthorSchema,
  createdAt: dateTimeSchema,
});
export type Review = z.infer<typeof reviewSchema>;

/** `GET /v1/reviews`: newest approved reviews first. */
export const reviewsQuerySchema = z.object({
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type ReviewsQuery = z.infer<typeof reviewsQuerySchema>;

export const reviewsResponseSchema = z.object({
  total: z.number().int().nonnegative(),
  /** Mean rating of approved reviews, null when there are none. */
  averageRating: z.number().min(0.5).max(5).nullable(),
  items: z.array(reviewSchema),
});
export type ReviewsResponse = z.infer<typeof reviewsResponseSchema>;
