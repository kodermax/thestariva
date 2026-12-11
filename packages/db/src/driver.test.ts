import { describe, expect, test } from "bun:test";
import { selectDbDriver, unpooledNeonConnectionString } from "./driver";

describe("selectDbDriver", () => {
  test("defaults to node-postgres for a local connection string", () => {
    expect(
      selectDbDriver(
        "postgres://postgres:password@localhost:5432/acme",
        undefined,
      ),
    ).toBe("node");
  });

  test("auto-detects neon-serverless for *.neon.tech URLs", () => {
    expect(
      selectDbDriver(
        "postgres://user:pass@ep-cool-name-123456.eu-central-1.aws.neon.tech/db",
        undefined,
      ),
    ).toBe("neon-serverless");
  });

  test("explicit override wins over auto-detection", () => {
    expect(
      selectDbDriver("postgres://user:pass@something.neon.tech/db", "node"),
    ).toBe("node");
    expect(
      selectDbDriver(
        "postgres://postgres@localhost:5432/acme",
        "neon-serverless",
      ),
    ).toBe("neon-serverless");
  });

  test("maps the legacy neon-http override to the transactional driver", () => {
    expect(
      selectDbDriver("postgres://postgres@localhost:5432/acme", "neon-http"),
    ).toBe("neon-serverless");
  });

  test("ignores an unknown override value", () => {
    expect(
      selectDbDriver("postgres://postgres@localhost:5432/acme", "bogus"),
    ).toBe("node");
  });

  test("falls back to node when no connection string is given", () => {
    expect(selectDbDriver(undefined, undefined)).toBe("node");
  });
});

describe("unpooledNeonConnectionString", () => {
  test("removes the Neon pooler segment for session-level features", () => {
    expect(
      unpooledNeonConnectionString(
        "postgres://user:pass@ep-cool-123-pooler.c-8.us-east-2.aws.neon.tech/db?sslmode=require",
      ),
    ).toBe(
      "postgres://user:pass@ep-cool-123.c-8.us-east-2.aws.neon.tech/db?sslmode=require",
    );
  });

  test("leaves direct Neon and non-Neon connection strings unchanged", () => {
    const directNeon =
      "postgres://user:pass@ep-cool-123.c-8.us-east-2.aws.neon.tech/db";
    const local = "postgres://postgres:password@localhost:5432/acme";
    expect(unpooledNeonConnectionString(directNeon)).toBe(directNeon);
    expect(unpooledNeonConnectionString(local)).toBe(local);
  });
});
