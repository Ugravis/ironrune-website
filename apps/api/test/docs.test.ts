import { describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import type { DatabaseConnection } from "../src/db/client.js";

const fakeDatabase: DatabaseConnection = {
  db: {} as DatabaseConnection["db"],
  ping: async () => true,
  close: async () => {},
};

describe("/docs", () => {
  it("serves the OpenAPI spec generated from the zod schemas", async () => {
    const app = await buildApp({ docs: true });
    const res = await app.inject({ method: "GET", url: "/docs/openapi.json" });
    expect(res.statusCode).toBe(200);
    const spec = res.json();
    expect(spec.openapi).toMatch(/^3\./);
    expect(spec.paths["/health/ready"].get.responses["503"]).toBeDefined();
    await app.close();
  });

  it("documents the game routes with the cabinet key", async () => {
    const app = await buildApp({ docs: true, database: fakeDatabase });
    const spec = (await app.inject({ method: "GET", url: "/docs/openapi.json" })).json();
    const events = spec.paths["/v1/game/level-runs/{id}/events"].post;
    expect(events.security).toEqual([{ cabinetKey: [] }]);
    expect(events.requestBody.content["application/json"].schema).toBeDefined();
    expect(Object.keys(events.responses)).toEqual(expect.arrayContaining(["200", "400", "401", "404", "429"]));
    expect(spec.paths["/v1/game/config"].get).toBeDefined();
    await app.close();
  });

  it("serves the Scalar reference without the strict CSP", async () => {
    const app = await buildApp({ docs: true });
    const res = await app.inject({ method: "GET", url: "/docs/" });
    expect(res.statusCode).toBe(200);
    expect(res.headers["content-type"]).toMatch(/text\/html/);
    expect(res.headers["content-security-policy"]).toBeUndefined();
    const health = await app.inject({ method: "GET", url: "/health" });
    expect(health.headers["content-security-policy"]).toBeDefined();
    await app.close();
  });

  it("is not served when disabled", async () => {
    const app = await buildApp();
    const res = await app.inject({ method: "GET", url: "/docs/openapi.json" });
    expect(res.statusCode).toBe(404);
    await app.close();
  });
});
