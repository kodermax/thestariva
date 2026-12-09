import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, session, user } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";

const PASSWORD = "test-password-123";
const NEW_PASSWORD = "new-password-456";

describe("password reset", () => {
  let testDb: Awaited<ReturnType<typeof createTestDb>>;

  beforeAll(async () => {
    testDb = await createTestDb();
  });
  afterAll(() => testDb.close());

  it("ends every session of the user once the password is reset", async () => {
    let resetUrl: string | undefined;
    const auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: testDb.db,
      sendEmail: async (data) => {
        if (data.type === "forget-password") resetUrl = data.url;
      },
    });
    const email = "reset@test.local";

    await auth.api.signUpEmail({
      body: { email, password: PASSWORD, name: "Reset" },
    });
    await auth.api.signInEmail({ body: { email, password: PASSWORD } });
    const [owner] = await testDb.db
      .select({ id: user.id })
      .from(user)
      .where(eq(user.email, email));
    const countSessions = async () =>
      testDb.db
        .select({ id: session.id })
        .from(session)
        .where(eq(session.userId, owner.id));
    expect(await countSessions()).toHaveLength(2);

    await auth.api.requestPasswordReset({ body: { email } });
    const token = new URL(resetUrl ?? "").pathname.split("/").pop();
    await auth.api.resetPassword({
      body: { newPassword: NEW_PASSWORD, token },
    });

    expect(await countSessions()).toHaveLength(0);
    await expect(
      auth.api.signInEmail({ body: { email, password: NEW_PASSWORD } }),
    ).resolves.toMatchObject({ user: { email } });
  });
});
