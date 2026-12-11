import { eq } from "drizzle-orm";
import { createDatabase } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";
import { cabinets } from "../db/schema/index.js";
import { parseEnv } from "../env.js";

// Usage: pnpm --filter api cabinet:delete <name> --yes   (image: node dist/scripts/delete-cabinet.js <name> --yes)
// Revokes the key and deletes every game the cabinet sent (sessions, level runs, events, positions).
// Reviews linked to those games are kept, unlinked. Typical use: purge simulated games before launch.
const name = process.argv[2]?.trim();
if (!name || !process.argv.includes("--yes")) {
  console.error("Usage: cabinet:delete <name> --yes   (deletes the cabinet and all its games)");
  process.exit(1);
}

const env = parseEnv();
await runMigrations(env.DATABASE_URL);
const database = createDatabase(env.DATABASE_URL);

try {
  const [cabinet] = await database.db
    .delete(cabinets)
    .where(eq(cabinets.name, name))
    .returning({ id: cabinets.id });

  if (!cabinet) {
    console.error(`No cabinet named "${name}".`);
    process.exitCode = 1;
  } else {
    console.log(`Cabinet "${name}" (id ${cabinet.id}) and all its games deleted.`);
  }
} finally {
  await database.close();
}
