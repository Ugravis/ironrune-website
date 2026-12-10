import { z } from "zod";
import { clientIdSchema, dateTimeSchema } from "./common.ts";
import { cabinetStatusSchema } from "./enums.ts";

/** `POST /v1/game/heartbeat`: sent every ~30 s while the game runs. */
export const heartbeatSchema = z.object({
  status: cabinetStatusSchema,
  /** Session being played, null when idle. */
  sessionId: clientIdSchema.nullable(),
  gameVersion: z.string().min(1).max(32),
});
export type Heartbeat = z.infer<typeof heartbeatSchema>;

export const heartbeatResponseSchema = z.object({
  serverTime: dateTimeSchema,
  /** Current `GET /v1/game/config` version: refetch the config when it changes. */
  configVersion: z.number().int().nonnegative(),
});
export type HeartbeatResponse = z.infer<typeof heartbeatResponseSchema>;

export const jsonValueSchema = z.json();

/** `GET /v1/game/config`: feature flags and balancing variables, keyed by name. */
export const gameConfigResponseSchema = z.object({
  /** Highest version among all entries: bumps on every change. */
  version: z.number().int().nonnegative(),
  values: z.record(z.string(), jsonValueSchema),
});
export type GameConfigResponse = z.infer<typeof gameConfigResponseSchema>;
