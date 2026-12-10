import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, sql, user as userTable } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";
import { resolveAuthEmailLocale } from "./email-locale";
import { signUpWithCode } from "./sign-up-with-code";

describe("resolveAuthEmailLocale", () => {
  it("prefers the saved account language", () => {
    expect(
      resolveAuthEmailLocale({
        userLanguage: "fr",
        headers: new Headers({
          cookie: "NEXT_LOCALE=es",
          "accept-language": "en-US,en;q=0.8",
        }),
      }),
    ).toBe("fr");
  });

  it("uses the localized site cookie for anonymous auth flows", () => {
    expect(
      resolveAuthEmailLocale({
        headers: new Headers({
          cookie: "theme=light; NEXT_LOCALE=es",
          "accept-language": "en-US,en;q=0.8",
        }),
      }),
    ).toBe("es");
  });

  it("matches Accept-Language region tags and quality values", () => {
    expect(
      resolveAuthEmailLocale({
        headers: new Headers({
          "accept-language": "pt-PT,pt;q=0.9,es-MX;q=0.8,en;q=0.7",
        }),
      }),
    ).toBe("es");
  });

  it("ignores locales with a zero Accept-Language quality", () => {
    expect(
      resolveAuthEmailLocale({
        headers: new Headers({ "accept-language": "pt,fr;q=0" }),
      }),
    ).toBe("en");
    expect(
      resolveAuthEmailLocale({
        headers: new Headers({ "accept-language": "pt,fr;q=0.8" }),
      }),
    ).toBe("fr");
  });

  it("falls back to English for unsupported locales", () => {
    expect(
      resolveAuthEmailLocale({
        userLanguage: "pt",
        headers: new Headers({ "accept-language": "pt-BR,pt;q=0.9" }),
      }),
    ).toBe("en");
  });

  it("falls back to English when no language is known", () => {
    expect(resolveAuthEmailLocale({})).toBe("en");
    expect(
      resolveAuthEmailLocale({
        userLanguage: null,
        headers: new Headers(),
      }),
    ).toBe("en");
  });
});

describe("auth email locale resolution", () => {
  let testDb: Awaited<ReturnType<typeof createTestDb>>;

  beforeAll(async () => {
    testDb = await createTestDb();
  });
  afterAll(() => testDb.close());

  it("sends OTP email in the saved account language", async () => {
    const sent: Array<{ locale: string; type: string }> = [];
    const auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: testDb.db,
      sendEmail: async (data) => {
        sent.push(data);
      },
    });

    await signUpWithCode(auth, testDb.db, {
      email: "ada@test.local",
      name: "Ada",
    });
    // Only the mail sent by the test itself is of interest below.
    sent.length = 0;
    await testDb.db.execute(
      sql`update users set language = 'fr' where email = 'ada@test.local'`,
    );

    await auth.api.sendVerificationOTP({
      body: { email: "ada@test.local", type: "sign-in" },
      headers: new Headers({ "accept-language": "es-ES,es;q=0.9" }),
    });

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ locale: "fr", type: "sign-in" });
  });

  it("sends password reset email in the saved account language", async () => {
    const sent: Array<{ locale: string; type: string }> = [];
    const auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: testDb.db,
      sendEmail: async (data) => {
        sent.push(data);
      },
    });

    await signUpWithCode(auth, testDb.db, {
      email: "reset@test.local",
      name: "Reset",
    });
    sent.length = 0;
    await testDb.db.execute(
      sql`update users set language = 'fr' where email = 'reset@test.local'`,
    );

    await auth.api.requestPasswordReset({
      body: {
        email: "reset@test.local",
        redirectTo: "/auth/reset-password",
      },
      headers: new Headers({ cookie: "NEXT_LOCALE=es" }),
    });

    expect(sent).toHaveLength(1);
    expect(sent[0]).toMatchObject({ locale: "fr", type: "forget-password" });
  });

  it("stores the localized sign-up context as the initial account language", async () => {
    const auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: testDb.db,
      sendEmail: async () => {},
    });

    await signUpWithCode(auth, testDb.db, {
      email: "signup-locale@test.local",
      name: "Signup",
      headers: new Headers({
        cookie: "NEXT_LOCALE=fr",
        "accept-language": "es-ES,es;q=0.9",
      }),
    });

    const rows = await testDb.db
      .select({ language: userTable.language })
      .from(userTable)
      .where(eq(userTable.email, "signup-locale@test.local"));
    expect(rows[0]?.language).toBe("fr");
  });
});
