# Prompt: connect the IronRune Unity game to its API

**For the person running this:** ask the web team for a cabinet key, open the Unity project in your AI coding agent, and give it this whole file as the prompt. Put the key in the settings file yourself (section 3). Never paste it into the chat or commit it.

---

You are working in the Unity project of **IronRune**, a 3D third-person dungeon game that runs as a WebGL build on an arcade cabinet. The website and its API are online, but the game does not call the API yet. Add every call from the game to the API, the remote config, a 3-letter tag screen, and a QR code at the end of each game that lets the player leave a review.

This file is self-contained. For more detail: [API contract](https://github.com/Ugravis/ironrune-website/blob/develop/docs/game-api-contract.md), and a [reference client in TypeScript](https://github.com/Ugravis/ironrune-website/tree/develop/apps/api/src/simulator) that plays fake games through the same routes (it has no persistent queue: follow section 6 for that).

## 1. How to work

1. **Explore first.** Find the code for: game start, level loading, player damage and death, enemy death, abilities, thrown objects, zones, bosses, score, end screen, and return to the cabinet menu. Check whether the project uses the Anatidae Toolkit (`Assets/Anatidae`).
2. **Write a short plan**: one row per call or event, with the script and method where you hook it. Mark rows whose gameplay does not exist yet.
3. **Implement in the order of section 10**, and test each step.
4. **Do not build missing gameplay** (levels, enemies, bosses, abilities). Make the method ready to call and list it in your report.
5. Gameplay scripts call one facade, for example `GameTelemetry.EnemyKilled(...)`, and never deal with HTTP. The facade owns ids, batches, queue and network. It is a single `DontDestroyOnLoad` object: scene loads would otherwise kill its coroutines. It must never throw into gameplay code.

## 2. The cabinet

- The game is a WebGL build in Firefox ESR, served by Anatidae at `http://localhost:3000/<game>/`. No threads, no `HttpClient`, no sockets: use `UnityWebRequest` in coroutines.
- Holding the white button, or 60 s without input, returns to the menu: `BackToMenu()` changes the page and kills the game at once. Anything not saved by then is lost.
- No dedicated GPU, 8 GB of RAM: batch the sends, do not allocate every frame.
- The network can drop. The game must stay fully playable offline, and no game may be lost.

**Call the API directly, not through the Anatidae proxy** (`/proxy`, `AnatidaeProxyWebRequest`), even though the course page recommends it. The proxy drops the `Authorization` header on GET, hides error statuses, and has no PATCH. The API accepts any origin on `/v1/game/*`.

## 3. Settings file

At boot, load `StreamingAssets/api.json` with `UnityWebRequest.Get` (in WebGL, `Application.streamingAssetsPath` is a URL; in the Editor, add `file://`):

```json
{
  "apiBaseUrl": "https://mmi24c16.mmi-troyes.fr/ironrune/api",
  "siteUrl": "https://mmi24c16.mmi-troyes.fr/ironrune",
  "cabinetKey": "",
  "locale": "fr"
}
```

- Git-ignore `api.json` and commit an `api.example.json` with an empty key.
- **Check the content, not the status.** When the file is missing, Anatidae can answer `200` with a JSON list of the folder. If `apiBaseUrl` or `cabinetKey` is missing or empty, run in offline mode: send nothing, queue nothing, use the default config, and use the `siteUrl` above.
- Never log the key. **A build published on the website must not contain it**: anyone can download its files. Only the cabinet's copy has one.

## 4. API calls

All routes start with `{apiBaseUrl}/v1/game`. Every request sends `Authorization: Bearer <cabinetKey>`; bodies are JSON (`Content-Type: application/json`).

| When | Call | Body |
|---|---|---|
| Boot | `GET /whoami` | none; returns `{ id, name }` |
| Boot, and when `configVersion` changes | `GET /config` | none; see section 7 |
| Every 30 s, and when `status` changes | `POST /heartbeat` | `{ status, sessionId, gameVersion }` |
| Game starts | `POST /sessions` | `{ id, gameVersion, startedAt }` |
| Level starts | `POST /sessions/{sessionId}/levels` | `{ id, level, startedAt }` |
| Every 10 s in a level, and at its end | `POST /level-runs/{levelRunId}/events` | `{ events: [...] }`, 1 to 500 |
| Same | `POST /level-runs/{levelRunId}/positions` | `{ samples: [{ tMs, x, y, z }] }`, 1 to 2000 |
| Level ends, after its last batches | `PATCH /level-runs/{levelRunId}` | `{ outcome, score, durationMs, damageDealt, damageTaken, endedAt }` |
| Tag screen finished | `PATCH /sessions/{sessionId}` | `{ playerTag, finalScore, outcome, endedAt }` |

- **Session**: one game, from "press start" to the tag screen.
- **Level run**: one each time the player enters a level, including each return to the lobby and each replay of the secret level. If the game lets the player retry after dying, end the run with `died` and start a new run in the same session.
- **Level `outcome`**: `cleared`, `died`, `abandoned`. `score` is what was earned in this run only; `finalScore` is the total shown to the player.
- **Session `outcome`**: `completed` (final boss `skatkrormr` beaten, even if the player dies later in a replay), `game_over` (died before that), `abandoned` (quit or timeout during play).
- **Only the first end of a session or level run is stored**: do not send the session `PATCH` before the tag screen is finished.
- **Positions**: one sample per second during the whole run, player position in world coordinates. Keep each level's origin and scale fixed between versions: the site adds all games up on one map.
- **Heartbeat**: `playing` with the current `sessionId`, or `idle` with `sessionId: null`. It returns `{ serverTime, configVersion }`. Log a warning if the cabinet clock is more than one minute off. The site shows the cabinet offline after 90 s without a request.

### Events

Every event has `id`, `tMs`, `type`, and an optional `position` `{ x, y, z }` (the player's). Always send `position` with `enemy_killed` and `player_died`: the heatmaps need it.

| `type` | Extra fields |
|---|---|
| `enemy_killed` | `enemy` (enemy or boss), `ability` (the one that dealt the last hit; `magnetic_push` for a thrown object) |
| `player_hit` | `source` (enemy, boss or `environment`), `damage`, `hpLeft` |
| `player_died` | `killer` (enemy, boss or `environment`) |
| `ability_used` | `ability` |
| `object_thrown` | `object` (free text, such as `crate`), `enemiesHit` (send it once the throw is over) |
| `zone_entered` | `zone` (free text, such as `balcony`) |
| `boss_phase` | `boss`, `phase` (1 when the fight starts, then 2, 3…) |

```json
{ "events": [
  { "id": "0d5cb0a4-6c1f-4f0e-9a53-2f4f1c7f7a10", "tMs": 5300, "type": "enemy_killed", "enemy": "carrier", "ability": "magnetic_push", "position": { "x": 12.5, "y": 0, "z": -4.2 } },
  { "id": "7e1a52f3-90bd-4b62-8c0e-5a0d1c3b9e21", "tMs": 6100, "type": "player_hit", "source": "crusher", "damage": 15, "hpLeft": 85 }
] }
```

### Accepted values

| Kind | Values |
|---|---|
| Levels | `lobby`, `mine`, `lab`, `forge`, `secret` |
| Mine enemies | `surveillance` (TripodBot), `miner` (DrillBot), `miner_claw` (ClawBot), `cutter` (SawBot), `intervention` |
| Lab enemies | `watchman` (Vigile), `crawling_hand` (Main_Rampante), `spine` (Echine), `slicer` (Mecha_Slicer) |
| Forge enemies | `forger`, `carrier`, `crusher`, `founder`, `guardian_light`, `guardian_heavy` |
| Bosses | `excavator` (mine), `proto_skormr` (lab), `war_robot` (forge), `skatkrormr` (secret) |
| Abilities | `basic`, `magnetic_pull`, `magnetic_push`, `ultimate` |

Some enemies and bosses may not be in the game yet. If the game has one that is not in this table, do not invent a value or use `environment`: skip its events, log a warning once, and list it in your report. The web team will add it. Do the same for a kill that no ability caused.

## 5. Rules that avoid a `400`

One invalid item makes the API refuse the **whole batch**, so check each item when it is recorded.

- **Ids**: UUID v4 (`Guid.NewGuid().ToString()`) for each session, level run and event. Create the id once and keep it on retries: sending it twice is harmless.
- **Dates**: `DateTime.UtcNow.ToString("o")`.
- **Integers from 0 to 2147483647**: `tMs`, `durationMs`, `score`, `finalScore`, `damageDealt`, `damageTaken`, `hpLeft`, `enemiesHit`. `damage` and `phase` start at 1. Round floats, clamp `hpLeft` to 0, skip hits without damage.
- **`tMs` and `durationMs`**: milliseconds since the level run started, in unscaled time.
- **`playerTag`**: exactly 3 letters `A–Z`, or `null`.
- **Nulls**: `playerTag` and the heartbeat's `sessionId` must be present even when `null`. `position` is the opposite: leave it out when unknown.
- **Text**: `object` and `zone` 1 to 64 characters, `gameVersion` 1 to 32 (`Application.version`).
- **Positions**: no `NaN` or `Infinity`; round to 2 decimals.

`JsonUtility` cannot write nulls or optional fields, or read the config. Use `com.unity.nuget.newtonsoft-json` and build payloads with `JObject`/`JArray`: unlike serialized classes, they are not affected by IL2CPP code stripping, which only shows in a real build.

## 6. Queue: never lose a game, never block the game

Every `POST` and `PATCH` of section 4 except the heartbeat goes through one ordered, persistent queue. `GET`s and heartbeats are sent directly and forgotten if they fail.

**Storage.** Save each request when it is queued, delete it once handled. Use `localStorage` through a `.jslib`: it writes immediately, while `PlayerPrefs` and `persistentDataPath` write in the background in WebGL and lose data when the page changes. In the Editor, fall back to `PlayerPrefs`.

```js
// Assets/Plugins/WebGL/IronRuneStore.jslib
mergeInto(LibraryManager.library, {
  IronRuneStoreSet: function (key, value) {
    try { localStorage.setItem(UTF8ToString(key), UTF8ToString(value)); return 1; }
    catch (e) { return 0; } // storage full
  },
  IronRuneStoreGet: function (key) {
    var value = localStorage.getItem(UTF8ToString(key));
    if (value === null) return 0; // null string in C#
    var size = lengthBytesUTF8(value) + 1;
    var buffer = _malloc(size);
    stringToUTF8(value, buffer, size);
    return buffer;
  },
  IronRuneStoreRemove: function (key) { localStorage.removeItem(UTF8ToString(key)); }
});
```

- Prefix keys with `ironrune.`: all games of the cabinet share about 5 MB.
- Use one key per request (method, path, body, session id, level run id) plus a small index, so that adding a request does not rewrite the queue. Never store the cabinet key.
- If storage is full, drop the oldest position batches, then the oldest event batches. Never drop a start or an end.

**Sending.** One request at a time, in order, `timeout = 10`:

| Response | Action |
|---|---|
| `200` | Remove it, send the next one |
| `404` whose JSON `message` starts with `Unknown` | The session or level run does not exist on the server. Log it, then remove this request and every queued request of that session (or level run) |
| `401` | Stop sending until the next boot, keep the queue, log "invalid cabinet key" |
| `429` | Wait for the seconds given in the `retry-after` header |
| `5xx`, any other `404`, timeout, no network | Retry after 1 s, 2 s, 4 s… up to 60 s, with a little random jitter |
| `400` and other `4xx` | Log the response body (it names the fields), remove it, continue |

PATCH: `new UnityWebRequest(url, "PATCH")` with an `UploadHandlerRaw` (UTF-8 JSON) and a `DownloadHandlerBuffer`.

**Leaving** (white button or 60 s without input). Replace every direct call to `BackToMenu()` with one method that runs once:

1. If a game is running, queue the current batches, the level `PATCH` (`abandoned`) and the session `PATCH` (`abandoned`, `playerTag: null`). If the game was already over (tag screen), keep its real outcome and score, with `playerTag: null`.
2. Let the queue send for at most 1 s of real time, then call `BackToMenu()`. What is left goes out at the next boot.

The cabinet rules allow 1.5 s in total from button press to menu. The toolkit's `MenuManager` uses all of it as hold time, so shorten the hold to 0.5 s. It also calls `BackToMenu()` on every frame once the time is reached.

**Crash or power cut.** While a session is open, keep a small record in storage: session id, level run id and its start time, scores, damage totals, last known time, and the real outcome once the game is over. Update it with each batch, and delete it when the session `PATCH` is queued. At boot, if a record exists, queue the missing `PATCH` calls (`abandoned`, or the real outcome) with the last known time as `endedAt`. Then send the queue.

## 7. Remote config

`GET /config` returns `{ "version": 3, "values": { "player.maxHp": 100, … } }`. Admins change these values on the website to balance the game.

- Save the last config received. Use it when the API cannot be reached; without one, use the game's own values.
- Apply a new config when the next game starts, never during a game.
- Ignore unknown keys and `site.*`.
- **Do not change the game's current balance.** The defaults below may differ from the game's real values. If the received value equals the default in this table, treat it as "not changed by an admin" and keep the game's own value. Otherwise, apply the received value. List every difference in your report: the web team will align its defaults.

| Key | Default | Effect in the game |
|---|---|---|
| `level.mine.enabled`, `level.lab.enabled`, `level.forge.enabled`, `level.secret.enabled` | `true` | `false`: the level cannot be entered. A disabled dungeon must not block access to the secret level |
| `ability.magnetic_pull.enabled`, `ability.magnetic_push.enabled`, `ability.ultimate.enabled` | `true` | `false`: the ability does nothing |
| `game.tutorial.enabled` | `true` | Show the tutorial at the start of a game |
| `game.reviewQrCode.enabled` | `true` | Show the QR code (section 8) |
| `player.maxHp` | 100 | Player HP at the start of each level |
| `player.damageMultiplier` | 1 | × all damage dealt by the player |
| `enemy.hpMultiplier` | 1 | × enemy HP, bosses excluded |
| `enemy.damageMultiplier` | 1 | × damage from enemies and bosses |
| `boss.excavator.hp` | 2000 | Mine boss HP |
| `boss.proto_skormr.hp` | 3000 | Lab boss HP |
| `boss.war_robot.hp` | 5000 | Forge boss HP |
| `boss.skatkrormr.hp` | 8000 | Secret boss HP |
| `ability.magnetic.range` | 8 | Pull and push range, in metres |
| `ability.ultimate.cooldownS` | 60 | Ultimate cooldown, in seconds |
| `score.killPoints` | 100 | Points per enemy killed |
| `score.timeBonusMultiplier` | 1 | × the end-of-level time bonus |

## 8. End of a game: tag, then QR code

1. Queue the last batches and the level `PATCH`.
2. **Tag screen**, after every game that ends by death or victory, not only for high scores. The player enters exactly 3 letters.
3. Queue the session `PATCH` with the tag and the final score.
4. **QR code screen**, unless `game.reviewQrCode.enabled` is `false`: the score, the tag, a call to action (French: "Scanne pour voir ta partie et laisser un avis") and the QR code. Keep it until the player presses a button or the 60 s timeout.

Do not leave `Time.timeScale` at 0 on these screens: the toolkit's inactivity timer and tag carousel use scaled time and would freeze.

If you reuse the toolkit's `HighscoreNameInput`, fix these points:

- Its alphabet also has digits, `♥` and `_`, which the API refuses. Keep only `A–Z` **plus the two final spaces**: the last two slots are "END" and "backspace". The letters in the prefab's carousel must match the array.
- "END" must do nothing before 3 letters (the toolkit fills short names with `_`), and must submit only once.
- `ShowHighscoreInput` never resets the previous name (`playerName == new char[3]` compares references). Reset the name, both indexes and `blockInput` each time it opens.
- Queue the session `PATCH` on submit, without waiting for the cabinet's own leaderboard. That leaderboard can stay, and may refuse some names: ignore its errors.

**QR code content:**

```
{siteUrl}/{locale}/sessions/{sessionId}#review
```

It opens the page of that game at its review form. The page only exists once the API has accepted `POST /sessions`. Until then (offline, or no key), show `{siteUrl}/{locale}/reviews`, and switch to the game's page if the request goes through while the screen is open.

Generate the code in the game, not with an online service (ZXing.Net supports Unity). Make it easy to scan: black on white, error correction M, a margin of 4 modules, a whole number of pixels per module, `FilterMode.Point`, at least 400 px wide on the 1920×1080 screen.

## 9. Testing

- **Before coding**, check the API from a terminal. The answer must contain `access-control-allow-origin: *` and list `PATCH`:

  ```bash
  curl -i -X OPTIONS https://mmi24c16.mmi-troyes.fr/ironrune/api/v1/game/whoami \
    -H "Origin: http://localhost:3000" -H "Access-Control-Request-Method: PATCH" \
    -H "Access-Control-Request-Headers: authorization,content-type"
  ```

- **Once `GET /config` works**, check that `values` contains `boss.excavator.hp`. If it does not, the server is older than this document and refuses some enemies: tell the web team before you send games.
- **Editor**: enough to test payloads, but not CORS, storage or stripping.
- **WebGL on Anatidae**: the real test. Clone https://github.com/XariusExcl/anatidae-arcade, put the build in `public/<game>/`, run `npm install` then `node server.js`, and open `http://localhost:3000/<game>/` in Firefox. Build with compression disabled: this server does not send the headers that compressed builds need.
- **Test games appear on the live site.** Enter the tag `TST` so that an admin can find and delete them. Abandoned games have no tag: log each session id at game start and list the abandoned test games in your report.

A game is visible at `{siteUrl}/fr/sessions/{sessionId}`, the ranking at `{siteUrl}/fr/leaderboard`. Only the web team can check the heatmaps and change the config in the admin.

## 10. Order of work and acceptance checks

1. Settings, `GET /whoami`, heartbeat.
   - [ ] `whoami` returns the cabinet name from a WebGL build in Firefox.
   - [ ] The site shows the cabinet online.
   - [ ] Without `api.json`, the game runs normally and sends nothing.
2. Queue, session and level runs.
   - [ ] A full game appears on its page with the right score and levels.
   - [ ] With the network cut during a game, the game stays playable, and everything arrives in order after reconnecting, including after a page reload.
   - [ ] Quitting with the white button gives an `abandoned` game. So does closing the tab, once the game is launched again.
3. Events and positions.
   - [ ] The kills on the game's page match what was played. No `400` in the console.
4. Remote config.
   - [ ] With an untouched config, the game's balance is the same as before your work.
   - [ ] A value changed in the admin applies to the next game, and still applies without network.
5. Tag screen and QR code.
   - [ ] A second game in a row starts with an empty tag, and both games reach the leaderboard.
   - [ ] A phone scanning the screen opens the review form of the right game.
   - [ ] Without network, the QR code opens the general reviews page.
   - [ ] On the tag and QR screens, 60 s without input returns to the menu.
6. On the real cabinet, if you have access to it.
   - [ ] The API is reachable from its network, and a queued game survives a browser restart.

## 11. Final report

- the calls and events connected, with the script that sends each one;
- what is ready but waits for missing gameplay;
- enemies, bosses, levels or kills without an accepted value;
- differences between the game's values and the config defaults;
- session ids of the abandoned test games;
- for each check of section 10: how you ran it and its result. Say clearly which ones you could not run.
