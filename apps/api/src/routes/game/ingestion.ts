import {
  batchResultSchema,
  errorResponseSchema,
  eventBatchSchema,
  gameConfigResponseSchema,
  heartbeatResponseSchema,
  heartbeatSchema,
  idParamsSchema,
  levelRunEndSchema,
  levelRunStartSchema,
  positionBatchSchema,
  sessionEndSchema,
  sessionStartSchema,
  writeResultSchema,
} from "@ironrune/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { getGameConfig } from "../../services/game-config.js";
import { GameIngestionService } from "../../services/game-ingestion.js";

const write = { 200: writeResultSchema, 404: errorResponseSchema };
const batch = { 200: batchResultSchema, 404: errorResponseSchema };

export const ingestionRoutes: FastifyPluginAsyncZod = async (app) => {
  const service = (req: FastifyRequest) => new GameIngestionService(app.database.db, req.cabinet!.id);

  /** Sends the result, or a 404 when the parent resource is unknown to this cabinet. */
  function reply<T>(res: FastifyReply, result: T | null, what: string) {
    if (result === null) {
      return res.code(404).send({ statusCode: 404, error: "Not Found", message: `Unknown ${what}` });
    }
    return res.send(result);
  }

  app.post(
    "/sessions",
    { schema: { summary: "Start a game", body: sessionStartSchema, response: { 200: writeResultSchema } } },
    async (req) => service(req).startSession(req.body),
  );

  app.patch(
    "/sessions/:id",
    { schema: { summary: "End a game", params: idParamsSchema, body: sessionEndSchema, response: write } },
    async (req, res) => reply(res, await service(req).endSession(req.params.id, req.body), "session"),
  );

  app.post(
    "/sessions/:id/levels",
    {
      schema: { summary: "Start a level run", params: idParamsSchema, body: levelRunStartSchema, response: write },
    },
    async (req, res) => reply(res, await service(req).startLevelRun(req.params.id, req.body), "session"),
  );

  app.patch(
    "/level-runs/:id",
    { schema: { summary: "End a level run", params: idParamsSchema, body: levelRunEndSchema, response: write } },
    async (req, res) => reply(res, await service(req).endLevelRun(req.params.id, req.body), "level run"),
  );

  app.post(
    "/level-runs/:id/events",
    { schema: { summary: "Send a batch of events", params: idParamsSchema, body: eventBatchSchema, response: batch } },
    async (req, res) =>
      reply(res, await service(req).addEvents(req.params.id, req.body.events), "level run"),
  );

  app.post(
    "/level-runs/:id/positions",
    {
      schema: { summary: "Send a batch of position samples", params: idParamsSchema, body: positionBatchSchema, response: batch },
    },
    async (req, res) =>
      reply(res, await service(req).addPositions(req.params.id, req.body.samples), "level run"),
  );

  app.get(
    "/config",
    { schema: { summary: "Feature flags and balancing variables", response: { 200: gameConfigResponseSchema } } },
    async () => getGameConfig(app.database.db),
  );

  app.post(
    "/heartbeat",
    { schema: { summary: "Cabinet online / playing", body: heartbeatSchema, response: { 200: heartbeatResponseSchema } } },
    async (req) => service(req).heartbeat(req.body),
  );
};
