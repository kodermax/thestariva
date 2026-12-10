import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, UserAuthEvent, user } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";
import { recordUserAuthEvent, resolveLoginMethod } from "./auth-events";
import { signUpWithCode } from "./sign-up-with-code";

let testDb: Awaited<ReturnType<typeof createTestDb>>;
let hookDb: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  // PGlite startup + migrations take seconds — keep them out of test timeouts.
  [testDb, hookDb] = await Promise.all([createTestDb(), createTestDb()]);
});

afterAll(async () => {
  await testDb.close();
  await hookDb.close();
});

describe("resolveLoginMethod", () => {
  it("resolves email, OTP and OAuth callback methods", () => {
    expect(resolveLoginMethod({ path: "/sign-in/email" })).toBe("email");
    expect(resolveLoginMethod({ path: "/sign-up/email" })).toBe("email");
    expect(resolveLoginMethod({ path: "/sign-in/email-otp" })).toBe(
      "email-otp",
    );
    expect(
      resolveLoginMethod({
        path: "/callback/google",
        params: { id: "google" },
      }),
    ).toBe("google");
  });
});

describe("recordUserAuthEvent", () => {
  it("stores an immutable sign-in row with network and device metadata", async () => {
    const userId = crypto.randomUUID();
    const sessionId = crypto.randomUUID();
    const createdAt = new Date("2026-01-02T10:00:00Z");
    await testDb.db.insert(user).values({
      id: userId,
      name: "Test User",
      email: `${userId}@test.local`,
    });

    await recordUserAuthEvent(
      testDb.db,
      {
        id: sessionId,
        userId,
        ipAddress: "203.0.113.10",
        userAgent: "Mozilla/5.0",
        city: "Paris",
        country: "FR",
        locale: "fr-FR",
        createdAt,
      },
      { path: "/sign-in/email-otp" },
    );

    const rows = await testDb.db
      .select()
      .from(UserAuthEvent)
      .where(eq(UserAuthEvent.userId, userId));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      userId,
      sessionId,
      method: "email-otp",
      ipAddress: "203.0.113.10",
      userAgent: "Mozilla/5.0",
      city: "Paris",
      country: "FR",
      locale: "fr-FR",
      createdAt,
    });
  });
});

describe("sign-in audit hook", () => {
  it("writes an auth event when Better Auth creates a session", async () => {
    const auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: hookDb.db,
      sendEmail: async () => {},
    });

    await signUpWithCode(auth, hookDb.db, {
      email: "audit@test.local",
      name: "Audit",
      headers: new Headers({
        "x-forwarded-for": "203.0.113.10",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0",
        "x-vercel-ip-city": "Paris",
        "x-vercel-ip-country": "FR",
        "accept-language": "fr-FR,fr;q=0.9",
      }),
    });

    const rows = await hookDb.db.select().from(UserAuthEvent);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      method: "email-otp",
      ipAddress: "203.0.113.10",
      userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0",
      city: "Paris",
      country: "FR",
      locale: "fr-FR",
    });
  });
});
