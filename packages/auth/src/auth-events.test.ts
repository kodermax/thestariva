import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, UserAuthEvent, user } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { recordUserAuthEvent, resolveLoginMethod } from "./auth-events";

let testDb: Awaited<ReturnType<typeof createTestDb>>;

beforeAll(async () => {
  testDb = await createTestDb();
});

afterAll(() => testDb.close());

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
