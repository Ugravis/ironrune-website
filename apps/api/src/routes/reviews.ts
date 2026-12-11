import rateLimit from "@fastify/rate-limit";
import {
  errorResponseSchema,
  reviewCreateSchema,
  reviewSchema,
  reviewsQuerySchema,
  reviewsResponseSchema,
} from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { TtlCache } from "../lib/ttl-cache.js";
import { getSiteFeatures } from "../services/game-config.js";
import { createReview, listReviews } from "../services/reviews.js";
import type { RateLimitOptions } from "./game/index.js";

export interface ReviewRoutesOptions {
  /** Per-IP limit on new reviews (tests override it). */
  rateLimit?: RateLimitOptions;
  cache?: boolean;
}

export const REVIEW_RATE_LIMIT: RateLimitOptions = { max: 5, timeWindow: "10 minutes" };

/** Seconds: browser/CDN max-age and server-side TTL of the list. */
const TTL = 30;

const ERRORS = {
  unknown_session: { statusCode: 404, error: "Not Found", message: "Unknown session" },
  author_required: { statusCode: 400, error: "Bad Request", message: "authorName is required" },
  already_reviewed: { statusCode: 409, error: "Conflict", message: "This game already has a review" },
  closed: { statusCode: 403, error: "Forbidden", message: "Reviews are closed" },
} as const;

/** Public reviews, mounted at `/v1/reviews`. No auth. */
export const reviewRoutes: FastifyPluginAsyncZod<ReviewRoutesOptions> = async (app, opts) => {
  const store = new TtlCache();
  const db = () => app.database.db;

  await app.register(rateLimit, { global: false });
  app.addHook("onRoute", (route) => {
    route.schema = { tags: ["reviews"], ...route.schema };
  });

  app.get(
    "/",
    {
      schema: {
        summary: "Latest approved reviews and the average rating",
        querystring: reviewsQuerySchema,
        response: { 200: reviewsResponseSchema },
      },
    },
    async (req, reply) => {
      const { limit } = req.query;
      reply.header("cache-control", `public, max-age=${TTL}, stale-while-revalidate=${TTL * 2}`);
      return opts.cache === false
        ? listReviews(db(), limit)
        : store.get(`reviews:${limit}`, TTL * 1000, () => listReviews(db(), limit));
    },
  );

  app.post(
    "/",
    {
      config: { rateLimit: opts.rateLimit ?? REVIEW_RATE_LIMIT },
      schema: {
        summary: "Post a review (live at once, or pending when pre-moderation is on)",
        body: reviewCreateSchema,
        response: {
          201: reviewSchema,
          400: errorResponseSchema,
          404: errorResponseSchema,
          403: errorResponseSchema,
          409: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      // Admin switch `site.reviews.enabled`.
      if (!(await getSiteFeatures(db())).reviews) return reply.code(403).send(ERRORS.closed);
      const result = await createReview(db(), req.body);
      if (!result.ok) {
        const error = ERRORS[result.error];
        return reply.code(error.statusCode).send(error);
      }
      store.clear();
      return reply.code(201).send(result.review);
    },
  );
};
