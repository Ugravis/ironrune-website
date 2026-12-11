import { buildApp } from "./app.js";
import { ensureBootstrapAdmin } from "./auth/admin-auth.js";
import { createDatabase } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";
import { parseEnv } from "./env.js";

const env = parseEnv();
await runMigrations(env.DATABASE_URL);
const database = createDatabase(env.DATABASE_URL);

const adminAuth = {
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  trustedOrigins: [new URL(env.BETTER_AUTH_URL).origin, ...env.CORS_ORIGIN],
  secureCookies: env.BETTER_AUTH_URL.startsWith("https://"),
};

const app = await buildApp({
  logger: true,
  corsOrigin: env.CORS_ORIGIN,
  database,
  docs: env.ENABLE_API_DOCS,
  timezone: env.APP_TIMEZONE,
  adminAuth,
  analytics: {
    salt: env.BETTER_AUTH_SECRET,
    siteHosts: adminAuth.trustedOrigins.map((origin) => new URL(origin).hostname.replace(/^www\./, "")),
  },
  trustProxy: env.TRUST_PROXY,
});

if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
  const created = await ensureBootstrapAdmin(app.adminAuth, database.db, {
    email: env.ADMIN_EMAIL,
    password: env.ADMIN_PASSWORD,
  });
  if (created) app.log.info(`Bootstrap admin created: ${env.ADMIN_EMAIL}`);
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => {
    void app.close().then(() => process.exit(0));
  });
}

try {
  await app.listen({ port: env.PORT, host: env.HOST });
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
