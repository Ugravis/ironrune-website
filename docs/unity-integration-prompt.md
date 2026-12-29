# Prompt: connect the IronRune Unity game to its API

How to use this file: open the Unity project in your AI coding agent and give it this whole file as the prompt. Before you start, ask the web team for a cabinet key. Never paste the key into the chat or commit it.

---

You are working in the Unity project of **IronRune**, a 3D third-person dungeon game that runs as a WebGL build on an arcade cabinet. The website, the API and the database are finished and online. The game does not call the API yet. Your job is to add every call from the game to the API, plus a QR code at the end of each game that lets the player leave a review.

This file is self-contained. If you need more detail, these are public:

- API contract: https://github.com/Ugravis/ironrune-website/blob/develop/docs/game-api-contract.md
- Reference client (TypeScript, plays fake games through the same routes): https://github.com/Ugravis/ironrune-website/tree/develop/apps/api/src/simulator

## 1. How to work

1. **Explore first.** Find where the project handles: game start, level loading, player damage and death, enemy death, abilities, thrown objects, zones, boss phases, score, the end screen, and the return to the cabinet menu. Check whether it uses the Anatidae Toolkit (`Assets/Anatidae`).
2. **Show a short plan before coding**: a table with one row per API call or event, and the script and method where you will hook it. Mark the rows whose gameplay does not exist yet.
3. **Implement in the order of section 10**, testing each step.
4. **Do not build missing gameplay.** If a level, boss or ability does not exist yet, make the API method ready to call and list it in your final report.
5. Keep gameplay code unaware of HTTP: gameplay scripts call one facade (for example `GameTelemetry.EnemyKilled(...)`), and the facade handles ids, batches, the queue and the network.

## 2. Constraints of the cabinet

| Fact | Consequence |
|---|---|
| The game is a WebGL build in Firefox ESR, served by Anatidae at `http://localhost:3000` | No threads, no `HttpClient`, no sockets: use `UnityWebRequest` in coroutines |
| The white button and 60 s without input both return to the menu (`BackToMenu()` changes the page) | The game is killed at once: anything not saved yet is lost (section 6) |
| No dedicated GPU, 8 GB of RAM | Batch the sends, avoid allocations every frame |
| The network can drop | The game must be fully playable offline, and no game may be lost |

**Call the API directly. Do not use the Anatidae proxy** (`/proxy`, `AnatidaeProxyWebRequest`), even though the course page recommends it. Its GET drops the `Authorization` header, its POST always answers `200` even when the API refused the request, and it has no PATCH. The API accepts calls from any origin on `/v1/game/*`, so the proxy is not needed. The `?parametre=lecture` PHP example from the course does not apply to this project either.

Check the API is ready before coding. The response must contain `access-control-allow-origin: *` and list `PATCH` in `access-control-allow-methods`; if it does not, stop and tell the web team:

```bash
curl -i -X OPTIONS https://mmi24c16.mmi-troyes.fr/ironrune/api/v1/game/whoami \
  -H "Origin: http://localhost:3000" \
  -H "Access-Control-Request-Method: PATCH" \
  -H "Access-Control-Request-Headers: authorization,content-type"
```

## 3. Settings file

Read the settings at boot from `StreamingAssets/api.json` (in WebGL, `Application.streamingAssetsPath` is a URL: load it with `UnityWebRequest.Get`).

```json
{
  "apiBaseUrl": "https://mmi24c16.mmi-troyes.fr/ironrune/api",
  "siteUrl": "https://mmi24c16.mmi-troyes.fr/ironrune",
  "cabinetKey": "",
  "locale": "fr"
}
```

- Add `api.json` to `.gitignore` and commit an `api.example.json` with an empty key.
- If the file is missing or the key is empty, send nothing and let the game run normally with the default config.
- **A build published on the website must not contain a key**: anyone can download its files. Only the cabinet's copy has one.
- Every request sends `Authorization: Bearer <cabinetKey>`. Never log the key.

## 4. API calls

All routes start with `{apiBaseUrl}/v1/game`. Bodies are JSON (`Content-Type: application/json`) with camelCase fields.

| When | Call | Body |
|---|---|---|
| Boot | `GET /whoami` | none; returns `{ id, name }`, use it to check the key |
| Boot, and when `configVersion` changes | `GET /config` | none; see section 7 |
| Every 30 s | `POST /heartbeat` | `{ status, sessionId, gameVersion }` |
| Game starts | `POST /sessions` | `{ id, gameVersion, startedAt }` |
| Level starts | `POST /sessions/{sessionId}/levels` | `{ id, level, startedAt }` |
| About every 10 s in a level, and at its end | `POST /level-runs/{levelRunId}/events` | `{ events: [...] }`, 1 to 500 |
| Same | `POST /level-runs/{levelRunId}/positions` | `{ samples: [{ tMs, x, y, z }] }`, 1 to 2000 |
| Level ends | `PATCH /level-runs/{levelRunId}` | `{ outcome, score, durationMs, damageDealt, damageTaken, endedAt }` |
| Player tag entered | `PATCH /sessions/{sessionId}` | `{ playerTag, finalScore, outcome, endedAt }` |

Details:

- **Session**: one game, from "press start" to the tag screen. **Level run**: one per level entered, lobby included. The secret level can be replayed: one level run each time.
- **Level `outcome`**: `cleared`, `died`, `abandoned`. `score` is the score earned in that level only.
- **Session `outcome`**: `completed` (final boss beaten), `game_over` (player died), `abandoned` (quit or timeout).
- **Only the first end of a session or level run is stored.** Do not send the session `PATCH` before the tag screen is finished.
- **Positions**: one sample per second for the whole level run, player position in world coordinates. Keep each level's origin and scale fixed between versions: the site adds all games up on one map.
- **Heartbeat**: `status` is `playing` with the current `sessionId`, or `idle` with `sessionId: null` (title screen). It returns `{ serverTime, configVersion }`. Log a warning if the cabinet clock is more than one minute off. The site shows the cabinet offline after 90 s without a heartbeat.

### Events

Every event has `id`, `tMs`, `type`, and an optional `position` (`{ x, y, z }`, the player's position). Always send `position` with `enemy_killed` and `player_died`: the heatmaps need it.

| `type` | Extra fields |
|---|---|
| `enemy_killed` | `enemy` (enemy or boss), `ability` |
| `player_hit` | `source` (enemy, boss or `environment`), `damage`, `hpLeft` |
| `player_died` | `killer` (enemy, boss or `environment`) |
| `ability_used` | `ability` |
| `object_thrown` | `object` (free text, such as `crate`), `enemiesHit` |
| `zone_entered` | `zone` (free text, such as `balcony`) |
| `boss_phase` | `boss`, `phase` (1, 2, 3…) |

```json
{
  "events": [
    { "id": "0d5c…", "tMs": 5300, "type": "enemy_killed", "enemy": "carrier", "ability": "magnetic_push", "position": { "x": 12.5, "y": 0, "z": -4.2 } },
    { "id": "7e1a…", "tMs": 6100, "type": "player_hit", "source": "crusher", "damage": 15, "hpLeft": 85 }
  ]
}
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

**Some lab enemies and level bosses may not be in the game yet.** Do not create them. Make the code ready for them: `boss_phase`, the boss HP settings (section 7) and the `completed` outcome must only need one call once a boss exists. The API has a value for every boss; `excavator` has no HP setting yet.

If the game has an enemy that is not in this table, do not invent a value and do not use `environment`: skip its events, log a warning once, and list it in your report. The web team will add it.

## 5. Formatting rules that cause a `400`

One invalid item makes the API refuse the **whole batch**. Check these before sending:

- **Ids** are UUID v4, created by the game (`Guid.NewGuid().ToString()`), for each session, level run and event. Create the id once and keep it on retries: sending the same id twice is harmless.
- **Dates**: `DateTime.UtcNow.ToString("o")`.
- **Integers only, 0 or more**: `tMs`, `durationMs`, `score`, `finalScore`, `damageDealt`, `damageTaken`, `hpLeft`, `enemiesHit`. `damage` and `phase` must be at least 1. Round floats, clamp `hpLeft` to 0, and skip hits that deal no damage.
- **`tMs` and `durationMs`** are milliseconds since the level run started. Use unscaled time for both, so slow motion does not distort them.
- **`playerTag`** is exactly 3 letters `A–Z`, or `null`.
- **Nulls**: `playerTag` and the heartbeat's `sessionId` must be present even when `null`. `position` is the opposite: leave it out when unknown, `null` is refused.
- **Text**: `object` and `zone` are 1 to 64 characters, `gameVersion` 1 to 32 (use `Application.version`).
- No `NaN` or `Infinity` in positions.

`JsonUtility` cannot write nulls, optional fields or dictionaries. Use `com.unity.nuget.newtonsoft-json`, and protect the payload classes from IL2CPP code stripping (`[Preserve]` or `link.xml`). Test in a real WebGL build: stripping problems do not show in the Editor.

## 6. Queue: never lose a game, never block the game

Every `POST` and `PATCH` of section 4 goes through one ordered queue, except the heartbeat. Heartbeats and `GET`s are sent directly and forgotten if they fail.

**Storage.** Save each request when it is queued and delete it once the API has accepted it. Use the browser's `localStorage` through a small `.jslib`: it writes immediately. `PlayerPrefs` and `Application.persistentDataPath` write to IndexedDB in the background in WebGL, so the last data can be lost when `BackToMenu()` changes the page. In the Editor, fall back to `PlayerPrefs`.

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

- Prefix every key with `ironrune.`: all games of the cabinet share the same storage, about 5 MB in total.
- Store one key per queued request, plus a small index, so that adding a request does not rewrite the whole queue.
- If the storage is full, drop the oldest position batches, then the oldest event batches. Never drop a session or level start or end.
- Round positions to 2 decimals to keep batches small.

**Sending.** One request at a time, in order, with a 10 s timeout:

| Response | Action |
|---|---|
| `200` | Remove it, send the next one |
| `400` | Log the response body (it names the fields), remove it, continue |
| `401` | Stop sending, keep the queue, log "invalid cabinet key" |
| `404` | The parent session or level run is unknown. Retry up to 5 times, then log, remove it and continue, so that one bad item cannot block the queue forever |
| `429` | Wait for the number of seconds in the `retry-after` header |
| `5xx`, timeout, no network | Retry after 1 s, 2 s, 4 s… up to 60 s, with a little random jitter |

**PATCH** works with `new UnityWebRequest(url, "PATCH")`, an `UploadHandlerRaw` holding the UTF-8 JSON, and a `DownloadHandlerBuffer`.

**Leaving during a game** (white button or 60 s without input). Before `BackToMenu()`:

1. Queue the current batches, the level `PATCH` (`abandoned`) and the session `PATCH`. Use `abandoned` with `playerTag: null`, unless the game was already over (tag screen): then keep its real outcome.
2. Let the queue send for at most 1 s, then call `BackToMenu()` once. The cabinet rules allow 1.5 s in total between the button press and the menu, and the toolkit's `MenuManager` already uses all of it as hold time: shorten the hold (for example to 0.5 s).

**Crash or power cut.** While a game is running, keep a small record in storage: session id, level run id and its start time, scores, last known time, updated with each batch. At boot, if a record is still there, queue the missing `PATCH` calls with `abandoned` and the last known time as `endedAt`. Then send what is left in the queue.

## 7. Remote config

`GET /config` returns `{ "version": 3, "values": { "player.maxHp": 100, … } }`. Admins change these values on the website to balance the game.

- Keep the defaults below in the game, save the last config received, and use in this order: last received, then defaults.
- Apply a new config when the next game starts, never during a game.
- Ignore unknown keys. Ignore `site.*`: those are for the website.

| Key | Default | Effect in the game |
|---|---|---|
| `level.mine.enabled`, `level.lab.enabled`, `level.forge.enabled`, `level.secret.enabled` | `true` | `false`: the level cannot be entered. A disabled dungeon must not block access to the secret level |
| `ability.magnetic_pull.enabled`, `ability.magnetic_push.enabled`, `ability.ultimate.enabled` | `true` | `false`: the ability does nothing |
| `game.tutorial.enabled` | `true` | Show the tutorial at the start of a game |
| `game.reviewQrCode.enabled` | `true` | Show the QR code (section 8) |
| `player.maxHp` | 100 | Player HP at the start of each level |
| `player.damageMultiplier` | 1 | Multiplies all damage dealt by the player |
| `enemy.hpMultiplier` | 1 | Multiplies enemy HP, bosses excluded |
| `enemy.damageMultiplier` | 1 | Multiplies damage from enemies and bosses |
| `boss.proto_skormr.hp` | 3000 | Lab boss HP |
| `boss.war_robot.hp` | 5000 | Forge boss HP |
| `boss.skatkrormr.hp` | 8000 | Secret boss HP |
| `ability.magnetic.range` | 8 | Pull and push range, in metres |
| `ability.ultimate.cooldownS` | 60 | Ultimate cooldown, in seconds |
| `score.killPoints` | 100 | Points per enemy killed |
| `score.timeBonusMultiplier` | 1 | Multiplies the end-of-level time bonus |

If the game's current values differ from these defaults, do not change either side: list the differences in your report.

## 8. End of a game: tag, then QR code

1. The game ends: send the level `PATCH`.
2. **Tag screen**: the player enters exactly 3 letters. Show it after every game, not only for high scores. The toolkit's `HighscoreNameInput` also accepts digits, `♥` and `_`, and fills short names with `_`; the API refuses all of these. Limit it to `A–Z` (the letters in the prefab must match the `alphabet` array) and only allow "END" after 3 letters. Saving the score on the cabinet's own Anatidae leaderboard can stay: it is separate.
3. Queue the session `PATCH` with the tag and the final score.
4. **QR code screen**, unless `game.reviewQrCode.enabled` is `false`. Show the score, the tag, a short call to action (French: "Scanne pour voir ta partie et laisser un avis") and the QR code of:

```
{siteUrl}/{locale}/sessions/{sessionId}#review
```

For example `https://mmi24c16.mmi-troyes.fr/ironrune/fr/sessions/3f2b8c1e-6a4d-4e2f-9b7a-1c2d3e4f5a6b#review`. It opens the page of that game at the review form, and the review is signed with the player's tag.

- If the API has not accepted `POST /sessions` yet (offline, or no key), that page does not exist. Show `{siteUrl}/{locale}/reviews` instead, the general reviews page, and switch to the game's page if the request goes through while the screen is open.
- Generate the code in the game, not with an online service. ZXing.Net is a C# library that supports Unity.
- Make it easy to scan: dark on white, error correction M, an empty margin of 4 modules, `FilterMode.Point`, at least 400 px wide on the 1920×1080 screen.
- Keep it on screen until the player presses a button or the 60 s timeout returns to the menu.

## 9. Testing

- **Editor**: quick to test the payloads, but the browser's rules (CORS, storage, stripping) do not apply there.
- **WebGL on Anatidae**: the real test. Clone https://github.com/XariusExcl/anatidae-arcade, put the build in `public/<game>/`, run `npm install` then `node server.js`, and open it in Firefox at `http://localhost:3000`.
- Test games sent to production appear on the live site. Enter the tag `TST` in your tests, so that an admin can find these games and delete them (admin, Games page).

Where to look: `{siteUrl}/fr/sessions/{sessionId}` for a game, `{siteUrl}/fr/leaderboard` for the ranking. Ask the web team to check the heatmaps and the switches in the admin.

## 10. Order of work and acceptance checks

1. Settings, `GET /whoami`, heartbeat.
   - [ ] `whoami` returns the cabinet name from a WebGL build in Firefox.
   - [ ] The site shows the cabinet online.
2. Queue, session and level runs.
   - [ ] A full game appears on the leaderboard and on its page, with the right score and levels.
   - [ ] With the network cut during a game, the game stays playable, and everything arrives in order after reconnecting and after reloading the page.
   - [ ] Quitting with the white button during a game gives an `abandoned` game. Closing the tab does too, once the game is launched again.
3. Events and positions.
   - [ ] The kills on the game's page match what was played. No `400` in the console.
4. Remote config.
   - [ ] A value changed in the admin applies to the next game. Without network, the game uses the last config or the defaults.
5. Tag screen and QR code.
   - [ ] A phone scanning the cabinet's screen opens the review form of the right game.
   - [ ] Without network, the QR code opens the general reviews page.

## 11. Final report

End with a short report:

- the calls and events that are connected, with the script that sends each one;
- what is ready but waits for missing gameplay;
- enemies, bosses or levels without an accepted value;
- differences between the game's values and the config defaults;
- which checks of section 10 you ran, how, and their results. Say clearly which ones you could not run.
