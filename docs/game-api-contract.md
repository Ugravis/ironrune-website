# IronRune game ↔ API contract (v0)

Status: **draft v0**, written by the web team. Unity team: please review and comment on anything that does not match the game.

To start the Unity work, use [`unity-integration-prompt.md`](unity-integration-prompt.md): a self-contained brief based on this contract, with the cabinet's constraints. Keep both files in sync.

Source of truth for payloads: the zod schemas in [`packages/shared/src/game/`](../packages/shared/src/game/). The live OpenAPI reference is served at `/docs` by a local or dev API (see §7); it is off in production.

## 1. Overview

The cabinet (Unity build) reports what happens in each game to the API. The website uses it for the leaderboard, game summaries (QR code at the end of a game), live view and stats.

```
session (one game, from "press start" to the tag screen)
 └── level runs (one per level entered: lobby, mine, lab, forge, secret…)
      ├── events (kills, hits, deaths, abilities…)
      └── position samples (~1 per second, for heatmaps)
```

Typical flow for one game:

1. `POST /v1/game/sessions`: game starts.
2. For each level:
   1. `POST /v1/game/sessions/{sessionId}/levels`: level starts.
   2. `POST /v1/game/level-runs/{levelRunId}/events` and `…/positions`: batches, every few seconds or at the end of the level.
   3. `PATCH /v1/game/level-runs/{levelRunId}`: level ends (cleared, died, abandoned).
3. `PATCH /v1/game/sessions/{sessionId}`: game over, with the 3-letter player tag and the final score.

In parallel: `POST /v1/game/heartbeat` every ~30 s, and `GET /v1/game/config` at boot and whenever the heartbeat reports a new config version.

## 2. Rules

- **Base URL**: put it in the cabinet's config, not in code. Every route below is appended to it (`{baseUrl}/v1/game/…`).

  | Environment | Base URL |
  |---|---|
  | Production | `https://mmi24c16.mmi-troyes.fr/ironrune/api` |
  | Local stack (`docker compose up`, see §7) | `http://localhost:4000` |

- **Auth**: every request sends `Authorization: Bearer <cabinet key>`. Missing or wrong key: `401`. `GET /v1/game/whoami` returns `{ "id", "name" }` of the cabinet: use it to check a key.
- **Getting a key**: ask the web team. Each physical cabinet (and each dev machine that sends test games) gets its own named key, shown once when created. Keep it in a config file next to the cabinet's build (`StreamingAssets/api.json`), never in git, in the code, or in a build published on the website. A lost key cannot be recovered: the web team creates a new cabinet.
- **JSON**: `Content-Type: application/json`, UTF-8, camelCase fields.
- **Ids**: the game generates a **UUID v4** for every session, level run and event (`System.Guid.NewGuid().ToString()`). Sending the same id twice is a no-op, so any request can be retried safely.
- **Dates**: ISO 8601 with a timezone, e.g. `2026-12-10T14:03:00.000Z` (`DateTime.UtcNow.ToString("o")`). The API stores the cabinet's dates as sent: keep the cabinet clock synced (NTP). The heartbeat returns `serverTime`; log a warning when the clock is off by more than a minute.
- **Event time** (`tMs`): milliseconds since the start of the level run, integer ≥ 0.
- **Positions**: Unity world coordinates (`x`, `y`, `z`, floats, 1 unit = 1 m), the player's position. The admin heatmaps add up every game of a level on one top-down map (`x` to the right, `z` up, `y` ignored): keep each level's world origin and scale fixed across game versions, or old and new games no longer line up.
- **Integers**: every integer field is at most 2147483647 (32 bits), otherwise `400`.
- **Score**: integers ≥ 0, computed by the game. The API trusts them and never recomputes them.
- **Player tag**: exactly 3 uppercase letters `A–Z`, entered on the end screen. `null` if the player leaves without entering one.
- **Batch limits**: max **500** events and **2000** position samples per request. Split bigger batches.
- **HTTPS**: production is HTTPS only (Let's Encrypt certificate); `UnityWebRequest` handles it with no extra setup.
- **CORS**: the cabinet runs a WebGL build in a browser, served from `http://localhost:3000` (Anatidae). `/v1/game/*` accepts any origin, with `GET`, `POST` and `PATCH`: call it directly. The Anatidae `/proxy` does not work with this API (no `PATCH`, `Authorization` dropped on `GET`, error statuses lost on `POST`).

## 3. Endpoints

### Start a game: `POST /v1/game/sessions`

```json
{ "id": "3f2b8c1e-6a4d-4e2f-9b7a-1c2d3e4f5a6b", "gameVersion": "0.1.0", "startedAt": "2026-12-10T14:03:00.000Z" }
```

Response `200`: `{ "id": "3f2b8c1e-…", "created": true }` (`created: false` when it was already stored).

### End a game: `PATCH /v1/game/sessions/{id}`

```json
{ "playerTag": "ULY", "finalScore": 12500, "outcome": "game_over", "endedAt": "2026-12-10T14:21:40.000Z" }
```

`outcome`: `completed` (final boss beaten, even if the player dies later in a secret level replay), `game_over` (player died before that), `abandoned` (timeout, quit). Only the first end is stored: later ones return `created: false`. Unknown session: `404`.

### Start a level: `POST /v1/game/sessions/{sessionId}/levels`

```json
{ "id": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d", "level": "forge", "startedAt": "2026-12-10T14:10:00.000Z" }
```

`level`: `lobby`, `mine`, `lab`, `forge`, `secret`. The secret level can be run several times in one session (one level run each).

### End a level: `PATCH /v1/game/level-runs/{id}`

```json
{
  "outcome": "cleared",
  "score": 4200,
  "durationMs": 312000,
  "damageDealt": 5300,
  "damageTaken": 240,
  "endedAt": "2026-12-10T14:15:12.000Z"
}
```

`outcome`: `cleared`, `died`, `abandoned`. `score` is the score earned in this level.

### Send events: `POST /v1/game/level-runs/{id}/events`

```json
{
  "events": [
    { "id": "…", "tMs": 1200, "type": "zone_entered", "zone": "dump" },
    { "id": "…", "tMs": 5300, "type": "enemy_killed", "enemy": "carrier", "ability": "magnetic_push", "position": { "x": 12.5, "y": 0, "z": -4.2 } },
    { "id": "…", "tMs": 6100, "type": "player_hit", "source": "crusher", "damage": 15, "hpLeft": 85 },
    { "id": "…", "tMs": 7000, "type": "ability_used", "ability": "magnetic_pull" },
    { "id": "…", "tMs": 7400, "type": "object_thrown", "object": "crate", "enemiesHit": 2 },
    { "id": "…", "tMs": 90000, "type": "boss_phase", "boss": "war_robot", "phase": 2 },
    { "id": "…", "tMs": 95000, "type": "player_died", "killer": "war_robot" }
  ]
}
```

Response `200`: `{ "received": 7, "inserted": 7 }` (`inserted` excludes ids already stored).

Every event has `id`, `tMs`, `type` and an optional `position` (player position at that moment). Send it on `enemy_killed` and `player_died` whenever possible: the kill and death heatmaps only count events that have one.

| `type` | Extra fields |
|---|---|
| `enemy_killed` | `enemy` (enemy or boss), `ability` |
| `player_hit` | `source` (enemy, boss or `environment`), `damage` (> 0), `hpLeft` |
| `player_died` | `killer` (enemy, boss or `environment`) |
| `ability_used` | `ability` |
| `object_thrown` | `object` (free text, e.g. `crate`), `enemiesHit` |
| `zone_entered` | `zone` (free text, e.g. `balcony`) |
| `boss_phase` | `boss`, `phase` (1, 2, 3…) |

### Send positions: `POST /v1/game/level-runs/{id}/positions`

```json
{ "samples": [ { "tMs": 0, "x": 0, "y": 0, "z": 0 }, { "tMs": 1000, "x": 1.2, "y": 0, "z": 0.4 } ] }
```

About one sample per second, during the whole level run (they feed the presence heatmap and the path on the game detail page). A sample is identified by `(levelRunId, tMs)`: resending it is a no-op.

### Heartbeat: `POST /v1/game/heartbeat`

```json
{ "status": "playing", "sessionId": "3f2b8c1e-…", "gameVersion": "0.1.0" }
```

`status`: `idle` (attract screen, `sessionId: null`) or `playing`. Response: `{ "serverTime": "…", "configVersion": 3 }`. A cabinet with no heartbeat for 90 s is shown offline on the site.

### Config: `GET /v1/game/config`

```json
{ "version": 3, "values": { "level.secret.enabled": true, "player.maxHp": 100, "boss.war_robot.hp": 5000 } }
```

Feature flags and balancing variables edited from the admin (Switches and Balancing pages). Every key below is always present, with its default when the admin changed nothing. Until these defaults match the game's real values, a value equal to its default means "not changed": the game keeps its own value. `version` grows on every admin change. Keep these defaults in the game too, for when the API cannot be reached. Unknown keys: ignore them (new ones may appear). Source: `GAME_CONFIG` in [`packages/shared/src/admin/config.ts`](../packages/shared/src/admin/config.ts).

| Key | Type | Default | Range | Meaning |
|---|---|---|---|---|
| `level.mine.enabled`, `level.lab.enabled`, `level.forge.enabled`, `level.secret.enabled` | bool | `true` | | Level playable (the lobby is always on) |
| `ability.magnetic_pull.enabled`, `ability.magnetic_push.enabled`, `ability.ultimate.enabled` | bool | `true` | | Ability available (`basic` is always on) |
| `game.tutorial.enabled` | bool | `true` | | Show the tutorial |
| `game.reviewQrCode.enabled` | bool | `true` | | Show the QR code on the end screen (§4) |
| `player.maxHp` | number | 100 | 50–500 | Player HP |
| `player.damageMultiplier` | number | 1 | 0.25–3 | × damage dealt by the player |
| `enemy.hpMultiplier` | number | 1 | 0.25–3 | × enemy HP |
| `enemy.damageMultiplier` | number | 1 | 0.25–3 | × damage dealt by enemies |
| `boss.excavator.hp` | number | 2000 | 500–20000 | Mine boss HP |
| `boss.proto_skormr.hp` | number | 3000 | 500–20000 | Lab boss HP |
| `boss.war_robot.hp` | number | 5000 | 500–20000 | Forge boss HP |
| `boss.skatkrormr.hp` | number | 8000 | 500–20000 | Secret boss HP |
| `ability.magnetic.range` | number | 8 | 2–20 (m) | Pull/push range |
| `ability.ultimate.cooldownS` | number | 60 | 10–180 (s) | Ultimate cooldown |
| `score.killPoints` | number | 100 | 0–1000 | Points per kill |
| `score.timeBonusMultiplier` | number | 1 | 0–5 | × time bonus |
| `site.*` | bool | | | Website only: ignore |

## 4. End screen: QR code

After the player enters their tag (and the session `PATCH` is queued), show a QR code to the game summary page, unless `game.reviewQrCode.enabled` is `false`:

```
https://mmi24c16.mmi-troyes.fr/ironrune/{locale}/sessions/{sessionId}#review
```

`{locale}`: `fr` or `en` (the cabinet's language). Build it from a configurable site URL, like the API base URL. The page shows the score, levels and kills of that game, its leaderboard rank, and a form to leave a review linked to it (`#review` opens the page at this form). It works as soon as the session start reached the API; rank and score appear once the end has arrived. Until then (cabinet offline), show the general reviews page instead: `/{locale}/reviews`.

## 5. Values

| Kind | Values |
|---|---|
| Levels | `lobby`, `mine`, `lab`, `forge`, `secret` |
| Enemies | `surveillance` (TripodBot), `miner` (DrillBot), `miner_claw` (ClawBot), `cutter` (SawBot), `intervention` (mine) · `watchman` (Vigile), `crawling_hand` (Main_Rampante), `spine` (Echine), `slicer` (Mecha_Slicer) (lab) · `forger`, `carrier`, `crusher`, `founder`, `guardian_light`, `guardian_heavy` (forge) |
| Bosses | `excavator` (mine), `proto_skormr` (lab), `war_robot` (forge), `skatkrormr` (secret) |
| Abilities | `basic`, `magnetic_pull`, `magnetic_push`, `ultimate` |

`excavator` is the boss delivered as `Boss.fbx`; its name is provisional. If the game has an enemy without a value here, tell us its name and we add it (adding a value is backward compatible).

## 6. Errors and retries

| Status | Meaning | What the game does |
|---|---|---|
| `200` | Stored, or already stored | Remove from the queue |
| `400` | Invalid payload (body lists the fields) | Log it, drop it, do not retry |
| `401` | Missing or wrong key | Stop sending, show a maintenance warning |
| `404` with a message starting with `Unknown` | Parent session or level run unknown (deleted by an admin, or refused earlier) | Log it, drop it and every queued request of that session or level run. No retry: the queue is ordered, so the parent will not arrive later |
| Other `404` | Wrong base URL, or proxy problem | Retry with backoff, like a `5xx` |
| `429` | Rate limited (1200 requests/min per cabinet) | Retry after the `retry-after` header |
| `5xx`, network error | Server or connection down | Retry with backoff |

Error body: `{ "statusCode": 400, "error": "Bad Request", "message": "…" }`.

Recommended client behaviour:

- Keep an **ordered, persistent queue** (`localStorage` in WebGL: it writes at once, unlike `persistentDataPath`): the cabinet can be offline and must not lose a game.
- Send in order: session start before its level runs, a level run before its events.
- Backoff: 1 s, 2 s, 4 s… up to 60 s, with some random jitter. Never block gameplay on the API.
- Timeout of ~10 s per request.

Edge cases:

- **Crash or power cut mid-game**: the API never closes a session by itself (it stays "in progress" in the admin). At boot, for every session or level run left open in the queue, queue a `PATCH` with `outcome: "abandoned"` and the last known time as `endedAt`.
- **Events after the level end**: accepted, so a late batch can still be flushed after the level `PATCH`.
- **Several cabinets**: ids are UUIDs, no coordination needed. A cabinet can only read and change its own sessions (`404` otherwise).

## 7. Testing the integration

1. **Local stack** (no server needed): clone this repo, `docker compose up --build`, create a key with `docker compose exec api pnpm --filter api cabinet:create unity-dev`. Base URL `http://localhost:4000`, OpenAPI reference at http://localhost:4000/docs, the site at http://localhost:3000 shows what you send (leaderboard, `/fr/sessions/{id}`, admin heatmaps).
2. **Reference client**: [`apps/api/src/simulator/`](../apps/api/src/simulator/) plays fake games through these exact routes (queue order, batches, heartbeat). Read it when in doubt; `pnpm --filter api simulate -- --sessions 1 --live` shows the traffic of one game.
3. **Production**: test games show on the live site. Use the tag `TST`, then delete them from the admin (Games page, one by one).

Checklist before the cabinet goes live:

- [ ] `whoami` answers with the cabinet's name.
- [ ] A full game shows up on the leaderboard and on `/fr/sessions/{id}` (score, levels, kills).
- [ ] `enemy_killed` and `player_died` carry a `position`; samples are sent about once a second: the admin heatmaps fill in.
- [ ] Unplugging the network mid-game loses nothing: the queue flushes on reconnect, in order.
- [ ] Heartbeat every ~30 s: the cabinet shows "online" on the site; config changes in the admin reach the game.
- [ ] The QR code opens the right game summary on a phone.
