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
    expect(parseEnv({ DATABASE_URL: url, NODE_ENV: "production" }).ENABLE_API_DOCS).toBe(false);
    expect(parseEnv({ DATABASE_URL: url, NODE_ENV: "production", ENABLE_API_DOCS: "true" }).ENABLE_API_DOCS).toBe(true);
  });
});
