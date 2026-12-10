import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import type { DatabaseConnection } from "../src/db/client.js";

function fakeDatabase(up: boolean): DatabaseConnection {
  return {
    db: {} as DatabaseConnection["db"],
    ping: async () => up,
    close: async () => {},
  };
}

describe("GET /health", () => {
  it("returns ok", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok" });
    await app.close();
  });
});

describe("GET /health/ready", () => {
  it("returns 200 when the database is up", async () => {
    const app = await buildApp({ database: fakeDatabase(true) });
    const res = await app.inject({ method: "GET", url: "/health/ready" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok", checks: { database: "up" } });
    await app.close();
  });

  it("returns 503 when the database is down", async () => {
    const app = await buildApp({ database: fakeDatabase(false) });
    const res = await app.inject({ method: "GET", url: "/health/ready" });
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ status: "degraded", checks: { database: "down" } });
    await app.close();
  });
});
