import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, user } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";
import { signUpWithCode } from "./sign-up-with-code";

describe("password sign-up", () => {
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

  it("refuses to create an account from an unverified password form", async () => {
    await expect(
      auth.api.signUpEmail({
        body: {
          email: "someone-else@test.local",
          password: "test-password-123",
          name: "Squatter",
        },
      }),
    ).rejects.toMatchObject({
      body: { code: "EMAIL_PASSWORD_SIGN_UP_DISABLED" },
    });

    const rows = await testDb.db
      .select({ email: user.email })
      .from(user)
      .where(eq(user.email, "someone-else@test.local"));
    expect(rows).toHaveLength(0);
  });

  it("marks an account created with a sign-in code as verified", async () => {
    await signUpWithCode(auth, testDb.db, {
      email: "verified@test.local",
      name: "Verified",
    });

    const [row] = await testDb.db
      .select({ emailVerified: user.emailVerified })
      .from(user)
      .where(eq(user.email, "verified@test.local"));
    expect(row?.emailVerified).toBe(true);
  });

  it("reads the name only when the account is created", async () => {
    await signUpWithCode(auth, testDb.db, {
      email: "named@test.local",
      name: "Kept",
    });
    // The sign-in form sends a name on every attempt.
    await signUpWithCode(auth, testDb.db, {
      email: "named@test.local",
      name: "named",
    });

    const [row] = await testDb.db
      .select({ name: user.name })
      .from(user)
      .where(eq(user.email, "named@test.local"));
    expect(row?.name).toBe("Kept");
  });
});
