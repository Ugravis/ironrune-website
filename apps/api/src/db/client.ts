import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema/index.js";

export type Database = PostgresJsDatabase<typeof schema>;

export interface DatabaseConnection {
  db: Database;
  ping: () => Promise<boolean>;
  close: () => Promise<void>;
}

export function createDatabase(url: string): DatabaseConnection {
  const client = postgres(url, { max: 10 });
  const db = drizzle(client, { schema, casing: "snake_case" });

  return {
    db,
    ping: async () => {
      try {
        await client`select 1`;
        return true;
      } catch {
        return false;
      }
    },
    close: () => client.end({ timeout: 5 }),
  };
}
