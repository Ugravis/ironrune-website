import {
  adminGameDetailSchema,
  adminGamesExportQuerySchema,
  adminGamesQuerySchema,
  adminGamesResponseSchema,
  errorResponseSchema,
  idParamsSchema,
} from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { z } from "zod";
import { deleteAdminGame, exportAdminGamesCsv, getAdminGame, listAdminGames } from "../../services/admin/games.js";

export const gameRoutes: FastifyPluginAsyncZod<{ timezone: string }> = async (app, opts) => {
  app.get(
    "/games",
    {
      schema: { summary: "Games, newest first", querystring: adminGamesQuerySchema, response: { 200: adminGamesResponseSchema } },
    },
    async (req) => listAdminGames(app.database.db, req.query, opts.timezone),
  );

  app.get(
    "/games/export",
    {
      config: { audit: "games.export" },
      schema: {
        summary: "Filtered games as a CSV file (every page)",
        querystring: adminGamesExportQuerySchema,
        response: { 200: z.string().describe("text/csv") },
      },
    },
    async (req, reply) => {
      const day = new Date().toISOString().slice(0, 10);
      return reply
        .type("text/csv; charset=utf-8")
        .header("content-disposition", `attachment; filename="ironrune-games-${day}.csv"`)
        .header("cache-control", "no-store")
        .send(await exportAdminGamesCsv(app.database.db, req.query));
    },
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

  app.delete(
    "/games/:id",
    {
      config: { audit: "games.delete" },
      schema: {
        summary: "Delete a game, everything recorded for it and its review",
        params: idParamsSchema,
        response: { 204: z.null(), 404: errorResponseSchema },
      },
    },
    async (req, reply) => {
      if (!(await deleteAdminGame(app.database.db, req.params.id))) {
        return reply.code(404).send({ statusCode: 404, error: "Not Found", message: "Unknown game" });
      }
      return reply.code(204).send(null);
    },
  );
};
