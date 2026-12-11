import type { FastifyInstance } from "fastify";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { pageViews } from "../src/db/schema/index.js";
import { deviceClass, isBot, referrerHost, visitorHash } from "../src/services/analytics.js";
import { createTestAdmin, testAdminAuth } from "./helpers/admin.js";
import { createTestDatabase, type TestDatabase } from "./helpers/db.js";

const CHROME = "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/130 Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Mobile/15E148 Safari/604.1";

describe("analytics helpers", () => {
  it("classifies devices and bots", () => {
    expect(deviceClass(CHROME)).toBe("desktop");
    expect(deviceClass(IPHONE)).toBe("mobile");
    expect(deviceClass("Mozilla/5.0 (iPad; CPU OS 17_0)")).toBe("tablet");
    expect(isBot("Googlebot/2.1")).toBe(true);
    expect(isBot("")).toBe(true);
    expect(isBot(CHROME)).toBe(false);
  });

  it("keeps external referrer hosts only", () => {
    expect(referrerHost("https://www.google.com/search?q=x", ["ironrune.fr"])).toBe("google.com");
    expect(referrerHost("https://ironrune.fr/fr/stats", ["ironrune.fr"])).toBeNull();
    expect(referrerHost("not a url", [])).toBeNull();
  });

  it("rotates the visitor hash every day", () => {
    const a = visitorHash("salt", "1.2.3.4", CHROME, "2026-12-10");
    expect(visitorHash("salt", "1.2.3.4", CHROME, "2026-12-10")).toBe(a);
    expect(visitorHash("salt", "1.2.3.4", CHROME, "2026-12-11")).not.toBe(a);
  });
});

describe("traffic API", () => {
  let testDb: TestDatabase;
  let app: FastifyInstance;
  let admin: Awaited<ReturnType<typeof createTestAdmin>>;

  const view = (body: Record<string, unknown>, userAgent = CHROME) =>
    app.inject({
      method: "POST",
      url: "/v1/analytics/pageview",
      headers: { "user-agent": userAgent },
      payload: body,
    });

  beforeAll(async () => {
    testDb = await createTestDatabase();
    app = await buildApp({
      database: testDb.connection,
      adminAuth: testAdminAuth,
      analytics: { salt: "test-salt", siteHosts: ["localhost"] },
      pageViewRateLimit: { max: 1000, timeWindow: "1 minute" },
      timezone: "Europe/Paris",
    });
    admin = await createTestAdmin(app);
  });

  afterAll(async () => {
    await app?.close();
    await testDb?.drop();
  });

  it("records views and ignores bots and admin pages", async () => {
    expect((await view({ path: "/", locale: "fr", referrer: "https://www.google.com/" })).statusCode).toBe(204);
    await view({ path: "/leaderboard", locale: "fr", referrer: "http://localhost:3000/fr" });
    await view({ path: "/leaderboard", locale: "en" }, IPHONE);
    await view({ path: "/", locale: "fr" }, "Googlebot/2.1");
    await view({ path: "/admin/team", locale: "fr" });

    const rows = await testDb.connection.db.select().from(pageViews);
    expect(rows).toHaveLength(3);
    expect(rows.map((r) => r.referrerHost).filter(Boolean)).toEqual(["google.com"]);
  });

  it("rejects an invalid body", async () => {
    expect((await view({ path: "no-slash", locale: "fr" })).statusCode).toBe(400);
  });

  it("reports totals, daily series and breakdowns", async () => {
    // One view in the previous window, for the delta.
    await testDb.connection.db.insert(pageViews).values({
      path: "/stats",
      locale: "fr",
      device: "desktop",
      visitorHash: "old",
      createdAt: new Date(Date.now() - 10 * 86_400_000),
    });

    const res = await app.inject({ method: "GET", url: "/v1/admin/traffic?days=7", headers: admin.headers });
    expect(res.statusCode).toBe(200);
    const report = res.json();
    expect(report.totals).toEqual({ views: 3, visits: 2, previousViews: 1, previousVisits: 1 });
    expect(report.daily).toHaveLength(7);
    expect(report.daily.at(-1)).toMatchObject({ views: 3, visits: 2 });
    expect(report.topPages[0]).toEqual({ path: "/leaderboard", views: 2, visits: 2 });
    expect(report.devices).toEqual([
      { device: "desktop", views: 2 },
      { device: "mobile", views: 1 },
    ]);
  });

  it("refuses an unknown period and anonymous callers", async () => {
    expect((await app.inject({ method: "GET", url: "/v1/admin/traffic?days=5", headers: admin.headers })).statusCode).toBe(400);
    expect((await app.inject({ method: "GET", url: "/v1/admin/traffic" })).statusCode).toBe(401);
  });
});
