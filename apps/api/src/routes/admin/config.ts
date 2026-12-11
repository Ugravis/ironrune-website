import {
  adminConfigSchema,
  configDefaults,
  configKeyParamsSchema,
  configUpdateSchema,
  errorResponseSchema,
  type GameConfigKey,
} from "@ironrune/shared";
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod";
import { getAdminConfig, setConfigValue } from "../../services/game-config.js";

/** Switches and balancing variables. */
export const configRoutes: FastifyPluginAsyncZod = async (app) => {
  const db = () => app.database.db;

  app.get(
    "/config",
    { schema: { summary: "Switches and balancing variables", response: { 200: adminConfigSchema } } },
    async () => getAdminConfig(db()),
  );

  app.put(
    "/config/:key",
    {
      config: { audit: "config.update" },
      schema: {
        summary: "Change a switch or a variable (bumps the config version)",
        params: configKeyParamsSchema,
        body: configUpdateSchema,
        response: { 200: adminConfigSchema, 400: errorResponseSchema },
      },
    },
    async (req, reply) => {
      const result = await setConfigValue(db(), req.params.key as GameConfigKey, req.body.value, req.admin!.id);
      if (!result.ok) return reply.code(400).send({ statusCode: 400, error: "Bad Request", message: result.message });
      return getAdminConfig(db());
    },
  );

  app.delete(
    "/config/:key",
    {
      config: { audit: "config.reset" },
      schema: {
        summary: "Reset a switch or a variable to its default",
        params: configKeyParamsSchema,
        response: { 200: adminConfigSchema },
      },
    },
    async (req) => {
      const key = req.params.key as GameConfigKey;
      await setConfigValue(db(), key, configDefaults()[key], req.admin!.id);
      return getAdminConfig(db());
    },
  );
};
