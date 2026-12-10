import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { eq, user } from "@thestariva/db";
import { createTestDb } from "@thestariva/db/testing";

import { initAuth } from ".";
import { hasAdminRole, isAdmin } from "./roles";
import { signUpWithCode } from "./sign-up-with-code";

// ADMIN_EMAILS is pinned by test/setup.ts (and packages/api/test/setup.ts).
const ADMIN_EMAIL = "admin@test.local";

describe("hasAdminRole / isAdmin", () => {
  it("reads comma-separated Better Auth roles", () => {
    expect(hasAdminRole("admin")).toBe(true);
    expect(hasAdminRole("editor, admin")).toBe(true);
    expect(hasAdminRole("user")).toBe(false);
    expect(hasAdminRole(null)).toBe(false);
  });

  it("treats ADMIN_EMAILS as admins regardless of role", () => {
    expect(isAdmin({ email: "ADMIN@test.local", role: "user" })).toBe(true);
    expect(isAdmin({ email: "someone@test.local", role: "user" })).toBe(false);
  });
});

describe("ADMIN_EMAILS bootstrap hooks", () => {
  let testDb: Awaited<ReturnType<typeof createTestDb>>;
  let auth: ReturnType<typeof initAuth>;

  beforeAll(async () => {
    testDb = await createTestDb();
    auth = initAuth({
      baseUrl: "http://localhost:3000",
      productionUrl: "http://localhost:3000",
      secret: "test-secret-0123456789-0123456789-abcdef",
      database: testDb.db,
      // Password sign-up is closed: every test account is created with a code.
      sendEmail: async () => {},
    });
  });
  afterAll(() => testDb.close());

  async function roleOf(email: string) {
    const [row] = await testDb.db
      .select({ role: user.role })
      .from(user)
      .where(eq(user.email, email));
    return row?.role;
  }

  it("gives new users the default role and listed emails the admin role", async () => {
    await signUpWithCode(auth, testDb.db, {
      email: "regular@test.local",
      name: "R",
    });
    await signUpWithCode(auth, testDb.db, { email: ADMIN_EMAIL, name: "A" });

    expect(await roleOf("regular@test.local")).toBe("user");
    expect(await roleOf(ADMIN_EMAIL)).toBe("admin");
  });

  it("promotes a listed account on sign-in", async () => {
    await testDb.db
      .update(user)
      .set({ role: "user" })
      .where(eq(user.email, ADMIN_EMAIL));

    await signUpWithCode(auth, testDb.db, { email: ADMIN_EMAIL, name: "A" });

    expect(await roleOf(ADMIN_EMAIL)).toBe("admin");
  });
});
