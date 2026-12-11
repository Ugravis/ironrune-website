import { asc, count, eq } from "drizzle-orm";
import { createDatabase } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";
import { cabinets, gameSessions } from "../db/schema/index.js";
import { parseEnv } from "../env.js";

// Usage: pnpm --filter api cabinet:list   (image: node dist/scripts/list-cabinets.js)
const env = parseEnv();
await runMigrations(env.DATABASE_URL);
const database = createDatabase(env.DATABASE_URL);

try {
  const rows = await database.db
    .select({ name: cabinets.name, id: cabinets.id, lastSeenAt: cabinets.lastSeenAt, games: count(gameSessions.id) })
    .from(cabinets)
    .leftJoin(gameSessions, eq(gameSessions.cabinetId, cabinets.id))
    .groupBy(cabinets.id)
    .orderBy(asc(cabinets.name));

  if (rows.length === 0) console.log("No cabinet.");
  for (const row of rows) {
    console.log(`${row.name}\t${row.id}\t${row.games} games\tlast seen ${row.lastSeenAt?.toISOString() ?? "never"}`);
  }
} finally {
  await database.close();
}
