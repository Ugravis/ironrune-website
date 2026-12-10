import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  HOST: z.string().default("0.0.0.0"),
  CORS_ORIGIN: z
    .string()
    .default("http://localhost:3000")
    .transform((value) => value.split(",").map((origin) => origin.trim())),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
  /** Serve `/docs` (OpenAPI + Scalar). Defaults to on outside production. */
  ENABLE_API_DOCS: z.stringbool().optional(),
});

export type Env = Omit<z.infer<typeof envSchema>, "ENABLE_API_DOCS"> & { ENABLE_API_DOCS: boolean };

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  const env = result.data;
  return { ...env, ENABLE_API_DOCS: env.ENABLE_API_DOCS ?? env.NODE_ENV !== "production" };
}
