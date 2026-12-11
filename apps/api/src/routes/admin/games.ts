import {
  adminGameDetailSchema,
  adminGamesQuerySchema,
  adminGamesResponseSchema,
  errorResponseSchema,
  idParamsSchema,
} from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { getAdminGame, listAdminGames } from "../../services/admin/games.js";

export const gameRoutes: FastifyPluginAsyncZod<{ timezone: string }> = async (app, opts) => {
  app.get(
    "/games",
    {
      schema: { summary: "Games, newest first", querystring: adminGamesQuerySchema, response: { 200: adminGamesResponseSchema } },
    },
    async (req) => listAdminGames(app.database.db, req.query, opts.timezone),
  );

  app.get(
    "/games/:id",
    {
      schema: {
        summary: "Everything recorded for one game",
        params: idParamsSchema,
        response: { 200: adminGameDetailSchema, 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const game = await getAdminGame(app.database.db, req.params.id);
      return game ?? reply.code(404).send({ statusCode: 404, error: "Not Found", message: "Unknown game" });
    },
  );
};
