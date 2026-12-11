import { describe, expect, it } from "vitest";
import { parseEnv } from "../src/env.js";

describe("parseEnv", () => {
  it("applies defaults and splits CORS origins", () => {
    const env = parseEnv({
      DATABASE_URL: "postgres://u:p@localhost:5432/db",
      CORS_ORIGIN: "http://a.test, http://b.test",
    });
    expect(env.PORT).toBe(4000);
    expect(env.CORS_ORIGIN).toEqual(["http://a.test", "http://b.test"]);
  });

  it("rejects a missing DATABASE_URL", () => {
    expect(() => parseEnv({})).toThrow(/DATABASE_URL/);
  });

  it("enables API docs outside production unless overridden", () => {
    const url = "postgres://u:p@localhost:5432/db";
    expect(parseEnv({ DATABASE_URL: url }).ENABLE_API_DOCS).toBe(true);
    const prod = { DATABASE_URL: url, NODE_ENV: "production", BETTER_AUTH_SECRET: "x".repeat(32) };
    expect(parseEnv(prod).ENABLE_API_DOCS).toBe(false);
    expect(parseEnv({ ...prod, ENABLE_API_DOCS: "true" }).ENABLE_API_DOCS).toBe(true);
  });

  it("requires an auth secret in production only", () => {
    const url = "postgres://u:p@localhost:5432/db";
    expect(() => parseEnv({ DATABASE_URL: url, NODE_ENV: "production" })).toThrow(/BETTER_AUTH_SECRET/);
    expect(parseEnv({ DATABASE_URL: url }).BETTER_AUTH_SECRET.length).toBeGreaterThanOrEqual(32);
  });

  it("needs the bootstrap admin email and password together, empty meaning unset", () => {
    const url = "postgres://u:p@localhost:5432/db";
    expect(() => parseEnv({ DATABASE_URL: url, ADMIN_EMAIL: "a@b.dev" })).toThrow(/ADMIN_PASSWORD/);
    expect(parseEnv({ DATABASE_URL: url, ADMIN_EMAIL: "", ADMIN_PASSWORD: "" }).ADMIN_EMAIL).toBeUndefined();
  });
});
