import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { gameSessions } from "../src/db/schema/index.js";
import { createTestCabinet } from "./helpers/cabinet.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const uuid = () => crypto.randomUUID();

describe("reviews API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  const ids = { tagged: uuid(), untagged: uuid(), second: uuid(), first: uuid() };

  const post = (body: Record<string, unknown>, server = app) =>
    server.inject({ method: "POST", url: "/v1/reviews", payload: body });
  const list = () => app.inject({ method: "GET", url: "/v1/reviews" });
  const valid = { rating: 4, body: "Super jeu, la Fonderie est dure.", locale: "fr" };
  /** Extra app sharing the connection without closing it. */
  const buildSharedApp = (opts: Parameters<typeof buildApp>[0] = {}) =>
    buildApp({ ...opts, database: { ...testDb.connection, close: async () => {} } });

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({ database: testDb.connection, reviewRateLimit: { max: 100, timeWindow: "1 minute" } });
    const { db } = testDb.connection;
    const cabinetId = (await createTestCabinet(db)).cabinet.id;
    const session = (id: string, playerTag: string | null, finalScore: number | null = null) => ({
      id,
      cabinetId,
      gameVersion: "0.1.0",
      playerTag,
      finalScore,
      startedAt: new Date(),
      endedAt: finalScore === null ? null : new Date(),
    });
    await db
      .insert(gameSessions)
      .values([
        session(ids.tagged, "AAA"),
        session(ids.untagged, null),
        session(ids.second, "BBB", 5000),
        session(ids.first, "CCC", 9000),
      ]);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  it("signs a guest review with its pseudonym", async () => {
    const res = await post({ ...valid, authorName: "  Mira  " });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ rating: 4, author: { type: "guest", name: "Mira" } });
  });

  it("signs a review of a tagged game with its player tag", async () => {
    const res = await post({ ...valid, rating: 5, sessionId: ids.tagged, authorName: "ignored" });
    expect(res.statusCode).toBe(201);
    // Still running: no rank yet.
    expect(res.json().author).toEqual({ type: "player", playerTag: "AAA", sessionId: ids.tagged, rank: null });
  });

  it("gives the global rank of an ended game", async () => {
    const res = await post({ ...valid, sessionId: ids.second });
    expect(res.json().author).toEqual({ type: "player", playerTag: "BBB", sessionId: ids.second, rank: 2 });
    const listed = (await list()).json().items.find((r: { author: { sessionId?: string } }) => r.author.sessionId === ids.second);
    expect(listed.author.rank).toBe(2);
  });

  it("allows one review per game", async () => {
    expect((await post({ ...valid, sessionId: ids.tagged })).statusCode).toBe(409);
  });

  it("needs a pseudonym when the game has no tag", async () => {
    expect((await post({ ...valid, sessionId: ids.untagged })).statusCode).toBe(400);
    const res = await post({ ...valid, rating: 3.5, sessionId: ids.untagged, authorName: "Kai" });
    expect(res.statusCode).toBe(201);
    expect(res.json().rating).toBe(3.5);
  });

  it("rejects unknown games, invalid input and filled honeypots", async () => {
    expect((await post({ ...valid, sessionId: uuid(), authorName: "Kai" })).statusCode).toBe(404);
    expect((await post({ ...valid })).statusCode).toBe(400);
    expect((await post({ ...valid, authorName: "Kai", rating: 6 })).statusCode).toBe(400);
    expect((await post({ ...valid, authorName: "Kai", rating: 0 })).statusCode).toBe(400);
    expect((await post({ ...valid, authorName: "Kai", rating: 3.3 })).statusCode).toBe(400);
    expect((await post({ ...valid, authorName: "Kai", body: "  " })).statusCode).toBe(400);
    expect((await post({ ...valid, authorName: "Kai", website: "http://spam" })).statusCode).toBe(400);
  });

  it("lists approved reviews, newest first, with the average rating", async () => {
    const res = await list();
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.total).toBe(4);
    expect(body.averageRating).toBe(4.1); // (4 + 5 + 4 + 3.5) / 4
    expect(body.items[0].rating).toBe(3.5);
    expect(body.items[0].author).toEqual({ type: "guest", name: "Kai" });
  });

  it("shows a new review at once despite the cache", async () => {
    const cached = await buildSharedApp();
    try {
      const before = (await cached.inject({ method: "GET", url: "/v1/reviews" })).json().total;
      expect((await post({ ...valid, authorName: "Neo" }, cached)).statusCode).toBe(201);
      expect((await cached.inject({ method: "GET", url: "/v1/reviews" })).json().total).toBe(before + 1);
    } finally {
      await cached.close();
    }
  });

  it("rate limits new reviews per IP", async () => {
    const limited = await buildSharedApp({ reviewRateLimit: { max: 1, timeWindow: "1 minute" } });
    try {
      expect((await post({ ...valid, authorName: "Zed" }, limited)).statusCode).toBe(201);
      expect((await post({ ...valid, authorName: "Zed" }, limited)).statusCode).toBe(429);
    } finally {
      await limited.close();
    }
  });
});
