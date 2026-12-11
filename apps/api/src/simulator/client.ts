import {
  MAX_EVENTS_PER_BATCH,
  MAX_POSITIONS_PER_BATCH,
  type GameEvent,
  type Heartbeat,
  type LevelRunEnd,
  type LevelRunStart,
  type PositionSample,
  type SessionEnd,
  type SessionStart,
} from "@ironrune/shared";

const RETRIES = 5;

/** Minimal cabinet-side client of `/v1/game`, retrying like the real game should. */
export class GameApiClient {
  constructor(
    private readonly baseUrl: string,
    private readonly key: string,
  ) {}

  startSession = (body: SessionStart) => this.request("POST", "/sessions", body);
  endSession = (id: string, body: SessionEnd) => this.request("PATCH", `/sessions/${id}`, body);
  startLevelRun = (sessionId: string, body: LevelRunStart) =>
    this.request("POST", `/sessions/${sessionId}/levels`, body);
  endLevelRun = (id: string, body: LevelRunEnd) => this.request("PATCH", `/level-runs/${id}`, body);
  heartbeat = (body: Heartbeat) => this.request("POST", "/heartbeat", body);

  async sendEvents(levelRunId: string, events: GameEvent[]): Promise<void> {
    for (const chunk of chunks(events, MAX_EVENTS_PER_BATCH)) {
      await this.request("POST", `/level-runs/${levelRunId}/events`, { events: chunk });
    }
  }

  async sendPositions(levelRunId: string, samples: PositionSample[]): Promise<void> {
    for (const chunk of chunks(samples, MAX_POSITIONS_PER_BATCH)) {
      await this.request("POST", `/level-runs/${levelRunId}/positions`, { samples: chunk });
    }
  }

  private async request(method: string, path: string, body: unknown): Promise<unknown> {
    for (let attempt = 0; ; attempt++) {
      let res: Response | null = null;
      try {
        res = await fetch(`${this.baseUrl}/v1/game${path}`, {
          method,
          headers: { authorization: `Bearer ${this.key}`, "content-type": "application/json" },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(10_000),
        });
      } catch (err) {
        if (attempt >= RETRIES) throw err;
      }
      if (res?.ok) return res.json();
      if (res && res.status < 500 && res.status !== 429) {
        throw new Error(`${method} ${path} → ${res.status}: ${await res.text()}`);
      }
      if (attempt >= RETRIES) throw new Error(`${method} ${path} failed after ${RETRIES} retries`);
      const retryAfter = Number(res?.headers.get("retry-after"));
      await sleep(retryAfter > 0 ? retryAfter * 1000 : 2 ** attempt * 500);
    }
  }
}

export const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function chunks<T>(items: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}
