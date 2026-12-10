import type { GameApiClient } from "./client.js";
import { sleep } from "./client.js";
import type { SimulatedGame } from "./generate.js";

const LIVE_FLUSH_MS = 5000;
const HEARTBEAT_MS = 30_000;

/** Backfill: sends a finished game at once, in the order the cabinet would. */
export async function sendGame(client: GameApiClient, game: SimulatedGame): Promise<void> {
  await client.startSession(game.start);
  for (const run of game.levelRuns) {
    await client.startLevelRun(game.start.id, run.start);
    await client.sendEvents(run.start.id, run.events);
    await client.sendPositions(run.start.id, run.positions);
    await client.endLevelRun(run.start.id, run.end);
  }
  await client.endSession(game.start.id, game.end);
}

/** Live: replays the game in real time (divided by `speed`), flushing batches every 5 s. */
export async function playGameLive(client: GameApiClient, game: SimulatedGame, speed = 1): Promise<void> {
  const heartbeat = () =>
    client.heartbeat({ status: "playing", sessionId: game.start.id, gameVersion: game.start.gameVersion });
  await client.startSession(game.start);
  await heartbeat();
  let sinceHeartbeat = 0;

  for (const run of game.levelRuns) {
    await client.startLevelRun(game.start.id, run.start);
    for (let from = 0; from <= run.end.durationMs; from += LIVE_FLUSH_MS) {
      const to = from + LIVE_FLUSH_MS;
      await sleep(LIVE_FLUSH_MS / speed);
      const events = run.events.filter((e) => e.tMs >= from && e.tMs < to);
      const positions = run.positions.filter((p) => p.tMs >= from && p.tMs < to);
      if (events.length) await client.sendEvents(run.start.id, events);
      if (positions.length) await client.sendPositions(run.start.id, positions);
      sinceHeartbeat += LIVE_FLUSH_MS;
      if (sinceHeartbeat >= HEARTBEAT_MS) {
        sinceHeartbeat = 0;
        await heartbeat();
      }
    }
    await client.endLevelRun(run.start.id, run.end);
  }
  await client.endSession(game.start.id, game.end);
  await client.heartbeat({ status: "idle", sessionId: null, gameVersion: game.start.gameVersion });
}
