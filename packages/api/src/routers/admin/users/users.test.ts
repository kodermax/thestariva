import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { call, isDefinedError } from "@orpc/server";
import {
  account,
  eq,
  session as sessionTable,
  UserAttribution,
  UserAuthEvent,
  user as userTable,
} from "@thestariva/db";

import {
  ADMIN_EMAIL,
  createSession,
  setupTestApi,
} from "../../../../test/helpers";
import { adminUsersRouter } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

async function createAdmin() {
  return createSession(api.db, { role: "admin", name: "Admin" });
}

async function insertSession(
  userId: string,
  ipAddress = "203.0.113.10",
  createdAt = new Date(),
) {
  const now = createdAt;
  const [row] = await api.db
    .insert(sessionTable)
    .values({
      id: crypto.randomUUID(),
      token: crypto.randomUUID(),
      userId,
      ipAddress,
      userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0",
      city: "Москва",
      country: "RU",
      expiresAt: new Date(now.getTime() + 60_000),
      createdAt: now,
      updatedAt: now,
    })
    .returning();
  if (!row) throw new Error("Failed to insert session");
  return row;
}

async function insertAuthEvent(
  userId: string,
  ipAddress = "203.0.113.10",
  createdAt = new Date(),
) {
  const [row] = await api.db
    .insert(UserAuthEvent)
    .values({
      userId,
      sessionId: crypto.randomUUID(),
      method: "email",
      ipAddress,
      userAgent: "Mozilla/5.0 (Windows NT 10.0) Chrome/120.0",
      city: "Москва",
      country: "RU",
      createdAt,
    })
    .returning();
  if (!row) throw new Error("Failed to insert auth event");
  return row;
}

describe("admin.users.list", () => {
  it("returns users with attribution and latest session metadata", async () => {
    const admin = await createAdmin();
    const target = await createSession(api.db, {
      email: "lead@test.local",
      name: "Lead",
    });
    await insertSession(
      target.user.id,
      "198.51.100.10",
      new Date("2026-01-01T10:00:00Z"),
    );
    await insertSession(
      target.user.id,
      "203.0.113.10",
      new Date("2026-01-02T10:00:00Z"),
    );
    await api.db.insert(UserAttribution).values({
      userId: target.user.id,
      firstIpAddress: "203.0.113.10",
      firstCity: "Москва",
      firstCountry: "RU",
      utmSource: "yandex",
      utmCampaign: "spring",
      yclid: "click-1",
    });

    const result = await call(
      adminUsersRouter.list,
      { limit: 20, offset: 0, query: "lead" },
      { context: api.context(admin) },
    );

    expect(result.total).toBe(1);
    expect(result.items[0]).toMatchObject({
      email: "lead@test.local",
      attribution: { utmSource: "yandex", firstCity: "Москва" },
      latestSession: { ipAddress: "203.0.113.10", city: "Москва" },
    });
    expect(result.items[0]?.latestSession).not.toHaveProperty("token");
  });
});

describe("admin.users.byId", () => {
  it("returns detail without session tokens or account secrets", async () => {
    const admin = await createAdmin();
    const target = await createSession(api.db);
    await insertSession(target.user.id);
    await insertAuthEvent(target.user.id);
    await api.db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: "google-account-id",
      providerId: "google",
      userId: target.user.id,
      accessToken: "secret-access-token",
      password: "secret-password",
    });

    const result = await call(
      adminUsersRouter.byId,
      { id: target.user.id },
      { context: api.context(admin) },
    );

    expect(result.user.id).toBe(target.user.id);
    expect(result.sessions[0]).toMatchObject({
      ipAddress: "203.0.113.10",
      city: "Москва",
      browser: "Chrome",
      os: "Windows",
    });
    expect(result.sessions[0]).not.toHaveProperty("token");
    expect(result.authEvents[0]).toMatchObject({
      method: "email",
      ipAddress: "203.0.113.10",
      city: "Москва",
      browser: "Chrome",
      os: "Windows",
    });
    expect(result.accounts[0]).toMatchObject({ providerId: "google" });
    expect(result.accounts[0]).not.toHaveProperty("accessToken");
    expect(result.accounts[0]).not.toHaveProperty("password");
  });
});

describe("admin.users moderation", () => {
  it("does not let admins remove their own admin role", async () => {
    const admin = await createAdmin();
    const error = await call(
      adminUsersRouter.setRole,
      { id: admin.user.id, role: "user" },
      { context: api.context(admin) },
    ).catch((e) => e);

    expect(isDefinedError(error)).toBe(true);
    expect(error.code).toBe("CONFLICT");
  });

  it("bans a user and revokes existing sessions", async () => {
    const admin = await createAdmin();
    const target = await createSession(api.db);
    await insertSession(target.user.id);
    await insertAuthEvent(target.user.id);

    const updated = await call(
      adminUsersRouter.setBanned,
      { id: target.user.id, banned: true, reason: "spam" },
      { context: api.context(admin) },
    );
    const detail = await call(
      adminUsersRouter.byId,
      { id: target.user.id },
      { context: api.context(admin) },
    );

    expect(updated).toMatchObject({ banned: true, banReason: "spam" });
    expect(detail.stats.sessions).toBe(0);
    expect(detail.authEvents).toHaveLength(1);
  });

  it("rejects demoting a bootstrap admin email", async () => {
    const admin = await createAdmin();
    const bootstrapAdmin = await createSession(api.db, {
      email: ADMIN_EMAIL,
      role: "admin",
    });

    const error = await call(
      adminUsersRouter.setRole,
      { id: bootstrapAdmin.user.id, role: "user" },
      { context: api.context(admin) },
    ).catch((e) => e);

    expect(isDefinedError(error)).toBe(true);
    expect(error.code).toBe("CONFLICT");
    expect(error.message).toContain("ADMIN_EMAILS");
  });

  it("counts sessions actually removed by revokeSessions", async () => {
    const admin = await createAdmin();
    const target = await createSession(api.db);
    await insertSession(
      target.user.id,
      "203.0.113.10",
      new Date("2026-01-01T10:00:00Z"),
    );
    await insertSession(
      target.user.id,
      "203.0.113.11",
      new Date("2026-01-02T10:00:00Z"),
    );

    const result = await call(
      adminUsersRouter.revokeSessions,
      { id: target.user.id },
      { context: api.context(admin) },
    );
    const detail = await call(
      adminUsersRouter.byId,
      { id: target.user.id },
      { context: api.context(admin) },
    );

    expect(result.revoked).toBe(2);
    expect(detail.stats.sessions).toBe(0);
  });

  it("deletes a user with cascading sessions, accounts and attribution", async () => {
    const admin = await createAdmin();
    const target = await createSession(api.db);
    await insertSession(target.user.id);
    await insertAuthEvent(target.user.id);
    await api.db.insert(account).values({
      id: crypto.randomUUID(),
      accountId: "google-account-id",
      providerId: "google",
      userId: target.user.id,
    });
    await api.db.insert(UserAttribution).values({ userId: target.user.id });

    const result = await call(
      adminUsersRouter.delete,
      { id: target.user.id },
      { context: api.context(admin) },
    );

    expect(result).toEqual({ id: target.user.id });
    const remainingUsers = await api.db
      .select()
      .from(userTable)
      .where(eq(userTable.id, target.user.id));
    const remainingSessions = await api.db
      .select()
      .from(sessionTable)
      .where(eq(sessionTable.userId, target.user.id));
    const remainingAccounts = await api.db
      .select()
      .from(account)
      .where(eq(account.userId, target.user.id));
    const remainingAttributions = await api.db
      .select()
      .from(UserAttribution)
      .where(eq(UserAttribution.userId, target.user.id));
    const remainingAuthEvents = await api.db
      .select()
      .from(UserAuthEvent)
      .where(eq(UserAuthEvent.userId, target.user.id));

    expect(remainingUsers).toHaveLength(0);
    expect(remainingSessions).toHaveLength(0);
    expect(remainingAccounts).toHaveLength(0);
    expect(remainingAttributions).toHaveLength(0);
    expect(remainingAuthEvents).toHaveLength(0);
  });

  it("does not let admins delete their own account", async () => {
    const admin = await createAdmin();
    const error = await call(
      adminUsersRouter.delete,
      { id: admin.user.id },
      { context: api.context(admin) },
    ).catch((e) => e);

    expect(isDefinedError(error)).toBe(true);
    expect(error.code).toBe("CONFLICT");
  });
});
