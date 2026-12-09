import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";

describe("social sign-in", () => {
  let testDb: Awaited<ReturnType<typeof createTestDb>>;
  let auth: ReturnType<typeof initAuth>;

  beforeAll(async () => {
    testDb = await createTestDb();
    auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      googleClientId: "client-id",
      googleClientSecret: "client-secret",
      database: testDb.db,
    });
  });
  afterAll(() => testDb.close());

  // The sign-in form relies on this: without `errorCallbackURL`, Better Auth
  // sends a failed Google callback to the home page with an unread `?error=`.
  it("takes the sign-in page as the place to send a failed callback", async () => {
    const result = await auth.api.signInSocial({
      body: {
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/auth/login?next=%2Fdashboard",
      },
    });

    expect(result).toMatchObject({ redirect: true });
    expect(new URL(result.url).origin).toBe("https://accounts.google.com");
  });
});
