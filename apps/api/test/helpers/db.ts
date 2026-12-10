import { randomBytes } from "node:crypto";
import postgres from "postgres";
import { createDatabase, type DatabaseConnection } from "../../src/db/client.js";
import { runMigrations } from "../../src/db/migrate.js";

/** Server used by DB tests: CI sets it, locally it is the docker compose Postgres. */
export const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://ironrune:ironrune@localhost:5432/ironrune";

export interface TestDatabase {
  connection: DatabaseConnection;
  url: string;
  drop: () => Promise<void>;
}

/** Creates an isolated, migrated database (one per test file) and drops it afterwards. */
export async function createTestDatabase(): Promise<TestDatabase> {
  const name = `ironrune_test_${randomBytes(6).toString("hex")}`;
  const admin = postgres(TEST_DATABASE_URL, { max: 1, onnotice: () => {} });
  await admin.unsafe(`create database "${name}"`);

  const url = new URL(TEST_DATABASE_URL);
  url.pathname = `/${name}`;
  await runMigrations(url.toString());
  const connection = createDatabase(url.toString());

  return {
    connection,
    url: url.toString(),
    drop: async () => {
      await connection.close();
      await admin.unsafe(`drop database if exists "${name}" with (force)`);
      await admin.end({ timeout: 5 });
    },
  };
}
