import { generateCabinetKey, hashCabinetKey } from "../auth/cabinet-key.js";
import { createDatabase } from "../db/client.js";
import { runMigrations } from "../db/migrate.js";
import { cabinets } from "../db/schema/index.js";
import { parseEnv } from "../env.js";

// Usage: pnpm --filter api cabinet:create <name>   (image: node dist/scripts/create-cabinet.js <name>)
const name = process.argv[2]?.trim();
if (!name) {
  console.error("Usage: cabinet:create <name>");
  process.exit(1);
}

const env = parseEnv();
await runMigrations(env.DATABASE_URL);
const database = createDatabase(env.DATABASE_URL);

try {
  const key = generateCabinetKey();
  const [cabinet] = await database.db
    .insert(cabinets)
    .values({ name, apiKeyHash: hashCabinetKey(key) })
    .onConflictDoNothing({ target: cabinets.name })
    .returning({ id: cabinets.id });

  if (!cabinet) {
    console.error(`A cabinet named "${name}" already exists.`);
    process.exitCode = 1;
  } else {
    console.log(`Cabinet "${name}" created (id ${cabinet.id}).`);
    console.log("API key (shown once, store it in the cabinet build config):");
    console.log(key);
  }
} finally {
  await database.close();
}
