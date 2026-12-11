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
  /** IANA timezone of the venue (leaderboard periods, attendance hours). */
  APP_TIMEZONE: z
    .string()
    .default("Europe/Paris")
    .refine((tz) => Intl.supportedValuesOf("timeZone").includes(tz) || tz === "UTC", "Unknown timezone"),
  /** Serve `/docs` (OpenAPI + Scalar). Defaults to on outside production. */
  ENABLE_API_DOCS: z.stringbool().optional(),
  /** Signs admin session cookies: at least 32 random chars (`openssl rand -base64 32`). */
  BETTER_AUTH_SECRET: z.string().min(32).optional(),
  /** Public URL of the website: the browser reaches Better Auth through its `/api/auth` proxy. */
  BETTER_AUTH_URL: z.url().default("http://localhost:3000"),
  /** Behind a reverse proxy (staging, prod): trust `X-Forwarded-For` for client IPs. */
  TRUST_PROXY: z.stringbool().default(false),
  /** First admin, created at startup when missing. */
  ADMIN_EMAIL: z.email().optional(),
  ADMIN_PASSWORD: z.string().min(12).optional(),
});

const DEV_AUTH_SECRET = "dev-only-secret-do-not-use-in-production!";

export type Env = Omit<z.infer<typeof envSchema>, "ENABLE_API_DOCS" | "BETTER_AUTH_SECRET"> & {
  ENABLE_API_DOCS: boolean;
  BETTER_AUTH_SECRET: string;
};

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  // Compose passes unset `${VAR:-}` as "": treat it as missing.
  const defined = Object.fromEntries(Object.entries(source).filter(([, value]) => value !== ""));
  const result = envSchema.safeParse(defined);
  if (!result.success) {
    throw new Error(`Invalid environment variables:\n${z.prettifyError(result.error)}`);
  }
  const env = result.data;
  if (env.NODE_ENV === "production" && !env.BETTER_AUTH_SECRET) {
    throw new Error("Invalid environment variables:\nBETTER_AUTH_SECRET is required in production");
  }
  if (Boolean(env.ADMIN_EMAIL) !== Boolean(env.ADMIN_PASSWORD)) {
    throw new Error("Invalid environment variables:\nADMIN_EMAIL and ADMIN_PASSWORD go together");
  }
  return {
    ...env,
    ENABLE_API_DOCS: env.ENABLE_API_DOCS ?? env.NODE_ENV !== "production",
    BETTER_AUTH_SECRET: env.BETTER_AUTH_SECRET ?? DEV_AUTH_SECRET,
  };
}
