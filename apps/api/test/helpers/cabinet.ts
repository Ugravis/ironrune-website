import { generateCabinetKey, hashCabinetKey } from "../../src/auth/cabinet-key.js";
import type { Database } from "../../src/db/client.js";
import { cabinets } from "../../src/db/schema/index.js";

export async function createTestCabinet(db: Database, name = `cabinet-${crypto.randomUUID()}`) {
  const key = generateCabinetKey();
  const [cabinet] = await db
    .insert(cabinets)
    .values({ name, apiKeyHash: hashCabinetKey(key) })
    .returning();
  return { cabinet: cabinet!, key, headers: { authorization: `Bearer ${key}` } };
}
