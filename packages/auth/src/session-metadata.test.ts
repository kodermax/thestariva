import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { session } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";
import { getSessionMetadata } from "./session-metadata";
import { signUpWithCode } from "./sign-up-with-code";

describe("getSessionMetadata", () => {
  it("reads and decodes edge geo headers", () => {
    const metadata = getSessionMetadata(
      new Headers({
        "x-vercel-ip-city": "%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0",
        "x-vercel-ip-country-region": "MOW",
        "x-vercel-ip-country": "RU",
        "x-vercel-ip-timezone": "Europe%2FMoscow",
        "x-vercel-ip-latitude": "55.75",
        "x-vercel-ip-longitude": "37.61",
        "accept-language": "ru-RU,ru;q=0.9,en;q=0.8",
      }),
    );

    expect(metadata).toEqual({
      city: "Москва",
      region: "MOW",
      country: "RU",
      timezone: "Europe/Moscow",
      latitude: "55.75",
      longitude: "37.61",
      locale: "ru-RU",
    });
  });
});

describe("session metadata persistence", () => {
  let testDb: Awaited<ReturnType<typeof createTestDb>>;
  let auth: ReturnType<typeof initAuth>;

  beforeAll(async () => {
    testDb = await createTestDb();
    auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: testDb.db,
      sendEmail: async () => {},
    });
  });
  afterAll(() => testDb.close());

  it("stores edge geo fields on the session created at sign-in", async () => {
    await signUpWithCode(auth, testDb.db, {
      email: "geo@test.local",
      name: "Geo",
      headers: new Headers({
        "x-vercel-ip-city": "%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0",
        "x-vercel-ip-country": "RU",
        "x-vercel-ip-timezone": "Europe%2FMoscow",
        "accept-language": "ru-RU,ru;q=0.9",
      }),
    });

    const rows = await testDb.db.select().from(session);
    expect(rows[0]).toMatchObject({
      city: "Москва",
      country: "RU",
      timezone: "Europe/Moscow",
      locale: "ru-RU",
    });
  });
});
