import rateLimit from "@fastify/rate-limit";
import {
  errorResponseSchema,
  invitationAcceptSchema,
  invitationPreviewSchema,
  invitationTokenParamsSchema,
} from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { acceptInvitation, previewInvitation } from "../services/admin/invitations.js";
import type { RateLimitOptions } from "./game/index.js";

export const INVITATION_RATE_LIMIT: RateLimitOptions = { max: 20, timeWindow: "10 minutes" };

const INVALID = { statusCode: 404, error: "Not Found", message: "Invalid or expired invitation" } as const;

/** Invite links, mounted at `/v1/invitations`. Public: the token is the secret. */
export const invitationRoutes: FastifyPluginAsyncZod<{ rateLimit?: RateLimitOptions }> = async (app, opts) => {
  await app.register(rateLimit, opts.rateLimit ?? INVITATION_RATE_LIMIT);
  app.addHook("onRoute", (route) => {
    route.schema = { tags: ["admin"], ...route.schema };
  });

  app.get(
    "/:token",
    {
      schema: {
        summary: "Check an invite link",
        params: invitationTokenParamsSchema,
        response: { 200: invitationPreviewSchema, 404: errorResponseSchema, 429: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const preview = await previewInvitation(app.database.db, req.params.token);
      return preview ?? reply.code(404).send(INVALID);
    },
  );

  app.post(
    "/:token/accept",
    {
      schema: {
        summary: "Accept an invite link: creates the admin account",
        params: invitationTokenParamsSchema,
        body: invitationAcceptSchema,
        response: {
          201: z.object({ email: z.email() }),
          400: errorResponseSchema,
          404: errorResponseSchema,
          429: errorResponseSchema,
        },
      },
    },
    async (req, reply) => {
      const result = await acceptInvitation(app.database.db, app.adminAuth, req.params.token, req.body);
      if (!result.ok) return reply.code(404).send(INVALID);
      return reply.code(201).send({ email: result.email });
    },
  );
};
