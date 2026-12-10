import type {
  DamageSource,
  Foe,
  GameEvent,
  Level,
  LevelRunEnd,
  LevelRunStart,
  PositionSample,
  SessionEnd,
  SessionStart,
} from "@ironrune/shared";
import { ABILITY_WEIGHTS, HOURLY_TRAFFIC, LEVEL_PROFILES, THROWABLE_OBJECTS } from "./profiles.js";
import type { Random } from "./random.js";

export interface SimulatedLevelRun {
  start: LevelRunStart;
  events: GameEvent[];
  positions: PositionSample[];
  end: LevelRunEnd;
}

export interface SimulatedGame {
  start: SessionStart;
  levelRuns: SimulatedLevelRun[];
  end: SessionEnd;
}

type EventInput = GameEvent extends infer E ? (E extends GameEvent ? Omit<E, "id" | "position"> : never) : never;

const GAME_VERSION = "0.1.0-sim";
const MAX_SECRET_LOOPS = 4;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** A pool of recurring players, so the same tags come back on the leaderboard. */
export function createTagPool(random: Random, size = 40): string[] {
  return Array.from({ length: size }, () =>
    Array.from({ length: 3 }, () => random.pick([...LETTERS])).join(""),
  );
}

/** Random start time in the last `days` days, following the venue's hourly traffic. */
export function pickStartTime(random: Random, days: number, now = new Date()): Date {
  const date = new Date(now);
  date.setDate(date.getDate() - random.int(0, Math.max(0, days - 1)));
  const weights = Object.fromEntries(HOURLY_TRAFFIC.map((w, hour) => [String(hour), w]));
  date.setHours(Number(random.weighted(weights)), random.int(0, 59), random.int(0, 59), 0);
  return date > now ? new Date(now.getTime() - random.int(10, 60) * 60_000) : date;
}

/** Plays a whole game: lobby, the 3 dungeons in random order, then secret loops while alive. */
export function simulateGame(random: Random, startedAt: Date, tag: string): SimulatedGame {
  const levels: Level[] = ["lobby", ...random.shuffle<Level>(["mine", "lab", "forge"])];
  const levelRuns: SimulatedLevelRun[] = [];
  let clock = startedAt.getTime() + random.int(5, 20) * 1000;
  let outcome: SessionEnd["outcome"] = "completed";
  let secretCleared = 0;

  for (let i = 0; ; i++) {
    const level = levels[i] ?? (i - levels.length < MAX_SECRET_LOOPS ? "secret" : null);
    if (!level) break;
    const run = simulateLevelRun(random, level, new Date(clock));
    levelRuns.push(run);
    clock = Date.parse(run.end.endedAt) + random.int(10, 40) * 1000;
    if (run.end.outcome !== "cleared") {
      outcome = run.end.outcome === "died" ? "game_over" : "abandoned";
      break;
    }
    if (level === "secret") secretCleared++;
  }
  if (outcome === "game_over" && secretCleared > 0) outcome = "completed";

  const finalScore = levelRuns.reduce((sum, run) => sum + run.end.score, 0);
  return {
    start: { id: crypto.randomUUID(), gameVersion: GAME_VERSION, startedAt: startedAt.toISOString() },
    levelRuns,
    end: {
      playerTag: outcome === "abandoned" && random.chance(0.7) ? null : tag,
      finalScore,
      outcome,
      endedAt: new Date(clock).toISOString(),
    },
  };
}

function simulateLevelRun(random: Random, level: Level, startedAt: Date): SimulatedLevelRun {
  const profile = LEVEL_PROFILES[level];
  const durationMs = random.int(profile.durationS[0], profile.durationS[1]) * 1000;
  const fate: LevelRunEnd["outcome"] = random.chance(profile.deathRate)
    ? "died"
    : level !== "lobby" && random.chance(0.03)
      ? "abandoned"
      : "cleared";
  // A death happens somewhere in the level, often at the boss.
  const endMs = fate === "cleared" ? durationMs : Math.round(durationMs * (0.3 + random.next() * 0.7));
  const bossStartMs = Math.round(durationMs * 0.8);
  const reachedBoss = profile.boss !== null && endMs > bossStartMs;

  const positions = walk(random, endMs);
  const at = (tMs: number) => positions[Math.min(positions.length - 1, Math.floor(tMs / 1000))];
  const events: GameEvent[] = [];
  const push = (event: EventInput) => {
    const p = at(event.tMs);
    events.push({ ...event, id: crypto.randomUUID(), position: p && { x: p.x, y: p.y, z: p.z } } as GameEvent);
  };

  profile.zones.forEach((zone, i) => {
    const tMs = Math.round((i / profile.zones.length) * durationMs);
    if (tMs < endMs) push({ type: "zone_entered", tMs, zone });
  });

  let kills = 0;
  for (let tMs = random.int(3000, 8000); tMs < Math.min(endMs, bossStartMs); tMs += random.int(3000, 12000)) {
    const ability = random.weighted(ABILITY_WEIGHTS);
    push({ type: "ability_used", tMs, ability });
    if (ability === "magnetic_push" && random.chance(0.6)) {
      push({ type: "object_thrown", tMs, object: random.pick(THROWABLE_OBJECTS), enemiesHit: random.int(0, 3) });
    }
    if (random.chance(0.8)) {
      push({ type: "enemy_killed", tMs: tMs + 200, enemy: random.weighted(profile.enemies as Record<Foe, number>), ability });
      kills++;
    }
  }

  let bossKilled = false;
  if (reachedBoss && profile.boss) {
    const phases = fate === "cleared" ? 3 : random.int(1, 3);
    for (let phase = 1; phase <= phases; phase++) {
      push({ type: "boss_phase", tMs: bossStartMs + (phase - 1) * 20_000, boss: profile.boss, phase });
    }
    if (fate === "cleared") {
      push({ type: "enemy_killed", tMs: endMs - 500, enemy: profile.boss, ability: "ultimate" });
      bossKilled = true;
    }
  }

  // Hits: the player survives with hp >= 1 unless this run ends in a death.
  let hp = 100;
  let damageTaken = 0;
  for (let tMs = random.int(5000, 15000); tMs < endMs - 1000; tMs += random.int(8000, 25000)) {
    const damage = Math.min(random.int(5, 25), hp - 1);
    if (damage <= 0) break;
    hp -= damage;
    damageTaken += damage;
    push({ type: "player_hit", tMs, source: hitSource(random, level, tMs >= bossStartMs), damage, hpLeft: hp });
  }
  if (fate === "died") {
    const killer = hitSource(random, level, reachedBoss);
    push({ type: "player_hit", tMs: endMs - 100, source: killer, damage: hp, hpLeft: 0 });
    push({ type: "player_died", tMs: endMs, killer });
    damageTaken += hp;
  }

  events.sort((a, b) => a.tMs - b.tMs);
  const score =
    kills * 100 + (bossKilled ? 2500 : 0) + (fate === "cleared" && level !== "lobby" ? 1000 : 0) + random.int(0, 99);

  return {
    start: { id: crypto.randomUUID(), level, startedAt: startedAt.toISOString() },
    events,
    positions,
    end: {
      outcome: fate,
      score: level === "lobby" ? 0 : score,
      durationMs: endMs,
      damageDealt: kills * random.int(40, 120) + (bossKilled ? 5000 : 0),
      damageTaken,
      endedAt: new Date(startedAt.getTime() + endMs).toISOString(),
    },
  };
}

function hitSource(random: Random, level: Level, atBoss: boolean): DamageSource {
  const { boss, enemies } = LEVEL_PROFILES[level];
  if (atBoss && boss && random.chance(0.8)) return boss;
  if (random.chance(0.1)) return "environment";
  return random.weighted(enemies as Record<Foe, number>);
}

/** ~1 Hz path moving forward through a linear level, with some sideways wandering. */
function walk(random: Random, durationMs: number): PositionSample[] {
  const samples: PositionSample[] = [];
  let x = 0;
  let z = 0;
  let heading = 0;
  for (let tMs = 0; tMs <= durationMs; tMs += 1000) {
    samples.push({ tMs, x: round(x), y: 0, z: round(z) });
    heading = Math.max(-1.2, Math.min(1.2, heading + (random.next() - 0.5) * 0.6));
    const speed = 1 + random.next() * 4;
    x += Math.sin(heading) * speed;
    z += Math.cos(heading) * speed;
  }
  return samples;
}

const round = (n: number) => Math.round(n * 100) / 100;
