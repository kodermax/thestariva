import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";

const BASE_URL = "http://localhost:3000";

function cookieHeader(headers: Headers) {
  return headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

describe("social sign-in", () => {
  let testDb: Awaited<ReturnType<typeof createTestDb>>;
  let auth: ReturnType<typeof initAuth>;

  beforeAll(async () => {
    testDb = await createTestDb();
    auth = initAuth({
      baseUrl: BASE_URL,
      productionUrl: BASE_URL,
      secret: "test-secret-0123456789-0123456789-abcdef",
      googleClientId: "client-id",
      googleClientSecret: "client-secret",
      database: testDb.db,
    });
  });
  afterAll(() => testDb.close());

  // The sign-in form relies on this: without `errorCallbackURL`, Better Auth
  // sends a failed callback to the home page with an unread `?error=`.
  it("sends a failed callback back to the sign-in page", async () => {
    const { response, headers } = await auth.api.signInSocial({
      body: {
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: "/auth/login?next=%2Fdashboard",
      },
      returnHeaders: true,
    });
    const state = new URL(response.url).searchParams.get("state");

    // What the browser does when the person cancels at Google.
    const callback = await auth.handler(
      new Request(
        `${BASE_URL}/api/auth/callback/google?${new URLSearchParams({ error: "access_denied", state: state ?? "" })}`,
        { headers: { cookie: cookieHeader(headers) } },
      ),
    );

    expect(callback.status).toBe(302);
    expect(callback.headers.get("location")).toBe(
      "/auth/login?next=%2Fdashboard&error=access_denied",
    );
  });
});
