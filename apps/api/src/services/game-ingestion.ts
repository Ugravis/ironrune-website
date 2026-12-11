import type {
  BatchResult,
  GameEvent,
  Heartbeat,
  HeartbeatResponse,
  LevelRunEnd,
  LevelRunStart,
  PositionSample,
  SessionEnd,
  SessionStart,
  WriteResult,
} from "@ironrune/shared";
import { and, eq, isNull, max, sql } from "drizzle-orm";
import type { Database } from "../db/client.js";
import { bannedTags, cabinets, gameConfig, gameEvents, gameSessions, levelRuns, positionSamples } from "../db/schema/index.js";

/** Writes from one cabinet. Every write is idempotent; `null` means the parent is unknown (404). */
export class GameIngestionService {
  constructor(
    private readonly db: Database,
    private readonly cabinetId: string,
  ) {}

  async startSession(input: SessionStart): Promise<WriteResult> {
    const rows = await this.db
      .insert(gameSessions)
      .values({
        id: input.id,
        cabinetId: this.cabinetId,
        gameVersion: input.gameVersion,
        startedAt: new Date(input.startedAt),
      })
      .onConflictDoNothing()
      .returning({ id: gameSessions.id });
    return { id: input.id, created: rows.length > 0 };
  }

  async endSession(id: string, input: SessionEnd): Promise<WriteResult | null> {
    const rows = await this.db
      .update(gameSessions)
      .set({
        playerTag: input.playerTag,
        // A banned tag is stored (stats) but hidden from every public page.
        tagHidden: input.playerTag
          ? sql`exists (select 1 from ${bannedTags} where ${bannedTags.tag} = ${input.playerTag})`
          : false,
        finalScore: input.finalScore,
        outcome: input.outcome,
        endedAt: new Date(input.endedAt),
      })
      .where(and(this.ownSession(id), isNull(gameSessions.endedAt)))
      .returning({ id: gameSessions.id });
    if (rows.length > 0) return { id, created: true };
    return (await this.sessionExists(id)) ? { id, created: false } : null;
  }

  async startLevelRun(sessionId: string, input: LevelRunStart): Promise<WriteResult | null> {
    if (!(await this.sessionExists(sessionId))) return null;
    const rows = await this.db
      .insert(levelRuns)
      .values({ id: input.id, sessionId, level: input.level, startedAt: new Date(input.startedAt) })
      .onConflictDoNothing()
      .returning({ id: levelRuns.id });
    return { id: input.id, created: rows.length > 0 };
  }

  async endLevelRun(id: string, input: LevelRunEnd): Promise<WriteResult | null> {
    const rows = await this.db
      .update(levelRuns)
      .set({
        outcome: input.outcome,
        score: input.score,
        durationMs: input.durationMs,
        damageDealt: input.damageDealt,
        damageTaken: input.damageTaken,
        endedAt: new Date(input.endedAt),
      })
      .where(and(this.ownLevelRun(id), isNull(levelRuns.endedAt)))
      .returning({ id: levelRuns.id });
    if (rows.length > 0) return { id, created: true };
    return (await this.levelRunExists(id)) ? { id, created: false } : null;
  }

  async addEvents(levelRunId: string, events: GameEvent[]): Promise<BatchResult | null> {
    if (!(await this.levelRunExists(levelRunId))) return null;
    const rows = await this.db
      .insert(gameEvents)
      .values(
        events.map(({ id, tMs, type, ...payload }) => ({ id, levelRunId, tMs, type, payload })),
      )
      .onConflictDoNothing()
      .returning({ id: gameEvents.id });
    return { received: events.length, inserted: rows.length };
  }

  async addPositions(levelRunId: string, samples: PositionSample[]): Promise<BatchResult | null> {
    if (!(await this.levelRunExists(levelRunId))) return null;
    const rows = await this.db
      .insert(positionSamples)
      .values(samples.map((s) => ({ levelRunId, ...s })))
      .onConflictDoNothing()
      .returning({ tMs: positionSamples.tMs });
    return { received: samples.length, inserted: rows.length };
  }

  async heartbeat(input: Heartbeat): Promise<HeartbeatResponse> {
    await this.db
      .update(cabinets)
      .set({
        status: input.status,
        currentSessionId: input.status === "playing" ? input.sessionId : null,
        lastSeenAt: sql`now()`,
      })
      .where(eq(cabinets.id, this.cabinetId));
    const [config] = await this.db.select({ version: max(gameConfig.version) }).from(gameConfig);
    return { serverTime: new Date().toISOString(), configVersion: config?.version ?? 0 };
  }

  private ownSession(id: string) {
    return and(eq(gameSessions.id, id), eq(gameSessions.cabinetId, this.cabinetId));
  }

  /** Level run whose session belongs to this cabinet. */
  private ownLevelRun(id: string) {
    return and(
      eq(levelRuns.id, id),
      sql`exists (select 1 from ${gameSessions} where ${gameSessions.id} = ${levelRuns.sessionId} and ${gameSessions.cabinetId} = ${this.cabinetId})`,
    );
  }

  private async sessionExists(id: string): Promise<boolean> {
    const rows = await this.db.select({ id: gameSessions.id }).from(gameSessions).where(this.ownSession(id));
    return rows.length > 0;
  }

  private async levelRunExists(id: string): Promise<boolean> {
    const rows = await this.db.select({ id: levelRuns.id }).from(levelRuns).where(this.ownLevelRun(id));
    return rows.length > 0;
  }
}
