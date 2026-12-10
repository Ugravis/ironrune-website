import { buildApp } from "./app.js";
import { createDatabase } from "./db/client.js";
import { runMigrations } from "./db/migrate.js";
import { parseEnv } from "./env.js";

const env = parseEnv();
await runMigrations(env.DATABASE_URL);
const database = createDatabase(env.DATABASE_URL);

const app = await buildApp({
  logger: true,
  corsOrigin: env.CORS_ORIGIN,
  database,
  docs: env.ENABLE_API_DOCS,
  timezone: env.APP_TIMEZONE,
});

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
