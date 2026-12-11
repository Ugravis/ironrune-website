import {
  adminReviewsQuerySchema,
  adminReviewsResponseSchema,
  adminTagsQuerySchema,
  adminTagsResponseSchema,
  bannedTagCreateSchema,
  bannedTagParamsSchema,
  bannedTagsResponseSchema,
  errorResponseSchema,
  idParamsSchema,
  reviewModerationSchema,
  tagVisibilitySchema,
} from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import {
  banTag,
  deleteReview,
  listAdminReviews,
  listBannedTags,
  listTaggedGames,
  setReviewStatus,
  setTagHidden,
  unbanTag,
} from "../../services/admin/moderation.js";

const notFound = (message: string) => ({ statusCode: 404, error: "Not Found", message }) as const;

/** Reviews and player tags. Public pages pick changes up when their cache expires (≤ 60 s). */
export const moderationRoutes: FastifyPluginAsyncZod = async (app) => {
  const db = () => app.database.db;

  app.get(
    "/reviews",
    {
      schema: {
        summary: "Reviews, all statuses",
        querystring: adminReviewsQuerySchema,
        response: { 200: adminReviewsResponseSchema },
      },
    },
    async (req) => listAdminReviews(db(), req.query),
  );

  app.patch(
    "/reviews/:id",
    {
      config: { audit: "review.moderate" },
      schema: {
        summary: "Approve or reject a review",
        params: idParamsSchema,
        body: reviewModerationSchema,
        response: { 204: z.null(), 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      if (!(await setReviewStatus(db(), req.params.id, req.body.status))) return reply.code(404).send(notFound("Unknown review"));
      return reply.code(204).send(null);
    },
  );

  app.delete(
    "/reviews/:id",
    { config: { audit: "review.delete" }, schema: { summary: "Delete a review", params: idParamsSchema, response: { 204: z.null(), 404: errorResponseSchema } } },
    async (req, reply) => {
      if (!(await deleteReview(db(), req.params.id))) return reply.code(404).send(notFound("Unknown review"));
      return reply.code(204).send(null);
    },
  );

  app.get(
    "/tags",
    {
      schema: { summary: "Tagged games", querystring: adminTagsQuerySchema, response: { 200: adminTagsResponseSchema } },
    },
    async (req) => listTaggedGames(db(), req.query),
  );

  app.patch(
    "/sessions/:id/tag",
    {
      config: { audit: "tag.visibility" },
      schema: {
        summary: "Hide or show the player tag of a game",
        params: idParamsSchema,
        body: tagVisibilitySchema,
        response: { 204: z.null(), 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      if (!(await setTagHidden(db(), req.params.id, req.body.hidden))) return reply.code(404).send(notFound("Unknown tagged game"));
      return reply.code(204).send(null);
    },
  );

  app.get(
    "/banned-tags",
    { schema: { summary: "Banned player tags", response: { 200: bannedTagsResponseSchema } } },
    async () => listBannedTags(db()),
  );

  app.post(
    "/banned-tags",
    {
      config: { audit: "tag.ban" },
      schema: {
        summary: "Ban a tag (hides past and future games under it)",
        body: bannedTagCreateSchema,
        response: { 204: z.null() },
      },
    },
    async (req, reply) => {
      await banTag(db(), req.body.tag, req.admin!.id);
      return reply.code(204).send(null);
    },
  );

  app.delete(
    "/banned-tags/:tag",
    {
      config: { audit: "tag.unban" },
      schema: {
        summary: "Lift a ban (games under the tag become visible)",
        params: bannedTagParamsSchema,
        response: { 204: z.null(), 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      if (!(await unbanTag(db(), req.params.tag))) return reply.code(404).send(notFound("Tag not banned"));
      return reply.code(204).send(null);
    },
  );
};
