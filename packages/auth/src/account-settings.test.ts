import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, user } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";

const PASSWORD = "test-password-123";

function cookieHeader(headers: Headers) {
  return headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

describe("account settings auth flows", () => {
  let testDb: Awaited<ReturnType<typeof createTestDb>>;

  beforeAll(async () => {
    testDb = await createTestDb();
  });
  afterAll(() => testDb.close());

  it("updates name and language, then changes email after both OTP checks", async () => {
    const sent: Array<{ email: string; otp?: string; type: string }> = [];
    const auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: testDb.db,
      sendEmail: async (data) => {
        sent.push(data);
      },
    });

    const signUp = await auth.api.signUpEmail({
      body: {
        email: "settings@test.local",
        password: PASSWORD,
        name: "Before",
      },
      returnHeaders: true,
    });
    const headers = new Headers({ cookie: cookieHeader(signUp.headers) });

    await expect(
      auth.api.updateUser({
        body: { name: "After", language: "fr" },
        headers,
      }),
    ).resolves.toMatchObject({ status: true });
    const [updated] = await testDb.db
      .select({ name: user.name, language: user.language })
      .from(user)
      .where(eq(user.email, "settings@test.local"));
    expect(updated).toMatchObject({ name: "After", language: "fr" });

    // The first step of the form, as the browser sends it: signed in.
    await auth.api.sendVerificationOTP({
      body: { email: "settings@test.local", type: "email-verification" },
      headers,
    });
    const currentOtp = sent.find(
      (item) => item.type === "change-email-current",
    )?.otp;
    expect(currentOtp).toMatch(/^\d{6}$/);
    // The owner is asked to confirm the change, not to "finish setting up".
    expect(sent.at(-1)).toMatchObject({
      email: "settings@test.local",
      type: "change-email-current",
      locale: "fr",
    });

    await expect(
      auth.api.requestEmailChangeEmailOTP({
        body: { newEmail: "settings-new@test.local", otp: "000000" },
        headers,
      }),
    ).rejects.toThrow();
    await auth.api.requestEmailChangeEmailOTP({
      body: { newEmail: "settings-new@test.local", otp: currentOtp },
      headers,
    });
    const newOtp = sent.find((item) => item.type === "change-email")?.otp;
    expect(newOtp).toMatch(/^\d{6}$/);
    expect(sent.at(-1)).toMatchObject({
      email: "settings-new@test.local",
      type: "change-email",
      locale: "fr",
    });

    await expect(
      auth.api.changeEmailEmailOTP({
        body: { newEmail: "settings-new@test.local", otp: newOtp },
        headers,
      }),
    ).resolves.toMatchObject({ success: true });
    const [renamed] = await testDb.db
      .select({ email: user.email, emailVerified: user.emailVerified })
      .from(user)
      .where(eq(user.email, "settings-new@test.local"));
    expect(renamed).toMatchObject({
      email: "settings-new@test.local",
      emailVerified: true,
    });
  });
});
