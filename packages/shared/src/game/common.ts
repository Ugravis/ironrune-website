import { z } from "zod";

/** Client-generated UUID: makes every send idempotent. */
export const clientIdSchema = z.uuid();

/** Arcade-style player tag: exactly 3 uppercase letters. */
export const playerTagSchema = z.string().regex(/^[A-Z]{3}$/, "Expected exactly 3 letters A-Z");
export type PlayerTag = z.infer<typeof playerTagSchema>;

/** ISO 8601 date-time with a timezone (`Z` or an offset). */
export const dateTimeSchema = z.iso.datetime({ offset: true });

/** Integers are stored as Postgres `integer`: a bigger value is a 400, not a 500 the game would retry forever. */
export const MAX_INTEGER = 2_147_483_647;
export const countSchema = z.number().int().nonnegative().max(MAX_INTEGER);

/** Milliseconds since the start of the level run. */
export const levelTimeSchema = countSchema;

export const scoreSchema = countSchema;

export const vector3Schema = z.object({
  x: z.number(),
  y: z.number(),
  z: z.number(),
});
export type Vector3 = z.infer<typeof vector3Schema>;

export const idParamsSchema = z.object({ id: clientIdSchema });
export type IdParams = z.infer<typeof idParamsSchema>;

/** Returned by every write: `created` is false when the id was already stored. */
export const writeResultSchema = z.object({
  id: clientIdSchema,
  created: z.boolean(),
});
export type WriteResult = z.infer<typeof writeResultSchema>;

export const batchResultSchema = z.object({
  received: z.number().int().nonnegative(),
  inserted: z.number().int().nonnegative(),
});
export type BatchResult = z.infer<typeof batchResultSchema>;

export const errorResponseSchema = z.object({
  statusCode: z.number().int(),
  error: z.string(),
  message: z.string(),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;
