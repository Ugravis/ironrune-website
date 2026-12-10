import type { GameConfigResponse } from "@ironrune/shared";
import type { Database } from "../db/client.js";
import { gameConfig } from "../db/schema/index.js";

export async function getGameConfig(db: Database): Promise<GameConfigResponse> {
  const rows = await db.select().from(gameConfig);
  return {
    version: rows.reduce((v, row) => Math.max(v, row.version), 0),
    values: Object.fromEntries(rows.map((row) => [row.key, row.value])) as GameConfigResponse["values"],
  };
}
