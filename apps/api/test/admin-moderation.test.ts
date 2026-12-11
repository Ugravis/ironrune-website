import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { gameSessions } from "../src/db/schema/index.js";
import { createTestAdmin, testAdminAuth } from "./helpers/admin.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const uuid = () => crypto.randomUUID();

describe("admin moderation API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;
  let cabinet: { authorization: string };
  const ids = { bad: uuid(), good: uuid() };

  const as = (method: "GET" | "PATCH" | "POST" | "DELETE", url: string, payload?: object) =>
    app.inject({ method, url: `/v1/admin${url}`, headers: admin.headers, payload });
  const board = async () =>
    (await app.inject({ method: "GET", url: "/v1/leaderboard" })).json().entries.map((e: { playerTag: string }) => e.playerTag);

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({
      database: testDb.connection,
      adminAuth: testAdminAuth,
      publicCache: false,
      reviewRateLimit: { max: 100, timeWindow: "1 minute" },
    });
    admin = await createTestAdmin(app);
    const created = await createTestCabinet(testDb.connection.db);
    cabinet = created.headers;
    const ended = (id: string, playerTag: string, finalScore: number) => ({
      id,
      cabinetId: created.cabinet.id,
      gameVersion: "0.1.0",
      playerTag,
      finalScore,
      outcome: "game_over" as const,
      startedAt: new Date(),
      endedAt: new Date(),
    });
    await testDb.connection.db.insert(gameSessions).values([ended(ids.bad, "ASS", 9000), ended(ids.good, "BOB", 5000)]);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  describe("reviews", () => {
    it("lists, rejects, approves and deletes", async () => {
      const posted = await app.inject({
        method: "POST",
        url: "/v1/reviews",
        payload: { rating: 1, body: "Spam spam spam", locale: "fr", authorName: "Spammer" },
      });
      const id = posted.json().id;

      const list = (await as("GET", "/reviews?status=approved")).json();
      expect(list.counts).toEqual({ pending: 0, approved: 1, rejected: 0 });
      expect(list.items[0]).toMatchObject({ id, authorName: "Spammer", status: "approved" });

      expect((await as("PATCH", `/reviews/${id}`, { status: "rejected" })).statusCode).toBe(204);
      expect((await app.inject({ method: "GET", url: "/v1/reviews" })).json().total).toBe(0);
      expect((await as("DELETE", `/reviews/${id}`)).statusCode).toBe(204);
      expect((await as("DELETE", `/reviews/${id}`)).statusCode).toBe(404);
    });

    it("holds new reviews with pre-moderation on", async () => {
      await app.inject({
        method: "PUT",
        url: "/v1/admin/config/site.reviews.premoderation",
        headers: admin.headers,
        payload: { value: true },
      });
      const posted = await app.inject({
        method: "POST",
        url: "/v1/reviews",
        payload: { rating: 5, body: "Génial !", locale: "fr", authorName: "Léa" },
      });
      expect(posted.statusCode).toBe(201);
      expect((await as("GET", "/reviews?status=pending")).json().total).toBe(1);
      expect((await app.inject({ method: "GET", url: "/v1/reviews" })).json().total).toBe(0);
    });
  });

  describe("player tags", () => {
    it("hides a tag from the leaderboard and the game page", async () => {
      expect(await board()).toEqual(["ASS", "BOB"]);
      expect((await as("PATCH", `/sessions/${ids.bad}/tag`, { hidden: true })).statusCode).toBe(204);
      expect(await board()).toEqual(["BOB"]);
      const summary = (await app.inject({ method: "GET", url: `/v1/sessions/${ids.bad}` })).json();
      expect(summary).toMatchObject({ playerTag: null, rank: null });
      const other = (await app.inject({ method: "GET", url: `/v1/sessions/${ids.good}` })).json();
      expect(other.rank).toBe(1);
      await as("PATCH", `/sessions/${ids.bad}/tag`, { hidden: false });
    });

    it("bans a tag for past and future games, then lifts the ban", async () => {
      expect((await as("POST", "/banned-tags", { tag: "ass" })).statusCode).toBe(204);
      expect(await board()).toEqual(["BOB"]);
      const tags = (await as("GET", "/tags?q=as")).json();
      expect(tags.items[0]).toMatchObject({ playerTag: "ASS", tagHidden: true, banned: true });

      // A new game ending with the banned tag is hidden at once.
      const id = uuid();
      await app.inject({
        method: "POST",
        url: "/v1/game/sessions",
        headers: cabinet,
        payload: { id, gameVersion: "0.1.0", startedAt: new Date().toISOString() },
      });
      await app.inject({
        method: "PATCH",
        url: `/v1/game/sessions/${id}`,
        headers: cabinet,
        payload: { playerTag: "ASS", finalScore: 99999, outcome: "completed", endedAt: new Date().toISOString() },
      });
      expect(await board()).toEqual(["BOB"]);

      expect((await as("DELETE", "/banned-tags/ASS")).statusCode).toBe(204);
      expect(await board()).toEqual(["ASS", "ASS", "BOB"]);
      expect((await as("DELETE", "/banned-tags/ASS")).statusCode).toBe(404);
    });

    it("rejects a malformed tag", async () => {
      expect((await as("POST", "/banned-tags", { tag: "A1" })).statusCode).toBe(400);
    });
  });
});
