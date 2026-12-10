import { parseArgs } from "node:util";
import { GameApiClient } from "../simulator/client.js";
import { createTagPool, pickStartTime, simulateGame } from "../simulator/generate.js";
import { Random } from "../simulator/random.js";
import { playGameLive, sendGame } from "../simulator/run.js";

// Usage: pnpm --filter api simulate -- --sessions 50 [--days 30] [--live] [--speed 10] [--seed 42]
// Needs CABINET_KEY (from cabinet:create) and API_URL (default http://localhost:4000).
const { values } = parseArgs({
  args: process.argv.slice(2).filter((arg) => arg !== "--"),
  options: {
    sessions: { type: "string", default: "50" },
    days: { type: "string", default: "30" },
    live: { type: "boolean", default: false },
    speed: { type: "string", default: "1" },
    seed: { type: "string" },
    url: { type: "string", default: process.env.API_URL ?? "http://localhost:4000" },
    key: { type: "string", default: process.env.CABINET_KEY },
  },
});

if (!values.key) {
  console.error("Missing cabinet key: set CABINET_KEY or pass --key (create one with cabinet:create).");
  process.exit(1);
}

const sessions = Number(values.sessions);
const days = Number(values.days);
const speed = Number(values.speed);
const random = new Random(values.seed ? Number(values.seed) : undefined);
const client = new GameApiClient(values.url.replace(/\/$/, ""), values.key);
const tags = createTagPool(random);

if (values.live) {
  console.log(`Live: ${sessions} game(s) in a row against ${values.url} (speed ×${speed}). Ctrl+C to stop.`);
  for (let i = 0; i < sessions; i++) {
    const game = simulateGame(random, new Date(), random.pick(tags));
    console.log(`[${i + 1}/${sessions}] ${game.start.id} ${game.levelRuns.map((r) => r.start.level).join(" → ")}`);
    await playGameLive(client, game, speed);
    console.log(`  ${game.end.outcome}, ${game.end.playerTag ?? "---"} ${game.end.finalScore} pts`);
  }
} else {
  const games = Array.from({ length: sessions }, () =>
    simulateGame(random, pickStartTime(random, days), random.pick(tags)),
  ).sort((a, b) => a.start.startedAt.localeCompare(b.start.startedAt));

  for (const [i, game] of games.entries()) {
    await sendGame(client, game);
    process.stdout.write(`\rSent ${i + 1}/${sessions} games`);
  }
  const events = games.reduce((n, g) => n + g.levelRuns.reduce((m, r) => m + r.events.length, 0), 0);
  console.log(`\nDone: ${sessions} games over ${days} days, ${events} events.`);
}
