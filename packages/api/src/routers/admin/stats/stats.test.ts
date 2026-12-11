import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { call } from "@orpc/server";
import {
  ActivationCode,
  BoostySale,
  Lesson,
  Masterclass,
  UserAttribution,
} from "@thestariva/db";

import { createSession, setupTestApi } from "../../../../test/helpers";
import { adminStatsRouter as router } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

describe("admin.stats", () => {
  it("returns overview, attention queue and recent operational activity", async () => {
    const session = await createSession(api.db, { role: "admin" });
    const context = api.context(session);

    const [published] = await api.db
      .insert(Masterclass)
      .values({
        slug: "dashboard-published",
        title: "Published dashboard masterclass",
        status: "published",
        priceCents: 1200,
      })
      .returning();
    const [draft] = await api.db
      .insert(Masterclass)
      .values({
        slug: "dashboard-draft",
        title: "Draft dashboard masterclass",
        status: "draft",
      })
      .returning();
    if (!published || !draft) throw new Error("masterclass insert failed");

    const [failedLesson] = await api.db
      .insert(Lesson)
      .values({
        masterclassId: published.id,
        title: "Failed lesson",
        videoStatus: "failed",
        videoError: [
          "ffmpeg exited with code 1",
          "ffmpeg version 7.1-static",
          "Error opening output file /tmp/hls/v0.m3u8: Invalid argument",
          "Conversion failed!",
        ].join("\n"),
      })
      .returning();
    if (!failedLesson) throw new Error("lesson insert failed");

    const [sale] = await api.db
      .insert(BoostySale)
      .values({
        boostyUserId: 12345,
        boostyPostId: crypto.randomUUID(),
        buyerEmail: "buyer@test.local",
        buyerName: "Buyer",
        amountRub: "1200.00",
        soldAt: new Date(),
      })
      .returning();
    if (!sale) throw new Error("sale insert failed");

    await api.db.insert(ActivationCode).values({
      code: "DASH-BOARD",
      masterclassId: published.id,
      email: "buyer@test.local",
      boostySaleId: sale.id,
    });
    await api.db.insert(UserAttribution).values({
      userId: session.user.id,
      utmSource: "pinterest",
    });

    const overview = await call(router.overview, undefined, { context });
    expect(overview.users.total).toBeGreaterThanOrEqual(1);
    expect(overview.masterclasses).toMatchObject({
      total: 2,
      published: 1,
      drafts: 1,
      paid: 1,
      free: 1,
    });
    expect(overview.lessons.failed).toBe(1);
    expect(overview.mediaPipeline).toEqual({
      mode: "local",
      triggerConfigured: false,
    });
    expect(overview.activationCodes.unsent).toBe(1);
    expect(overview.boostySales).toMatchObject({
      total: 1,
      last30Days: 1,
      revenueRubLast30Days: 1200,
    });

    const attention = await call(router.attention, undefined, { context });
    expect(attention.total).toBe(5);
    const kinds = attention.items.map((item) => item.kind);
    expect(kinds).toContain("lesson-video-failed");
    expect(kinds).toContain("activation-code-unsent");
    expect(kinds).toContain("masterclass-no-ready-lessons");
    expect(kinds).toContain("masterclass-missing-cover");
    expect(kinds).toContain("masterclass-missing-boosty-url");
    const failedVideo = attention.items.find(
      (item) => item.kind === "lesson-video-failed",
    );
    expect(failedVideo?.description).toContain(
      "Error opening output file /tmp/hls/v0.m3u8: Invalid argument",
    );
    expect(failedVideo?.description).not.toContain("ffmpeg exited with code 1");

    const activity = await call(router.activity, undefined, { context });
    expect(activity.content.recentMasterclasses[0]?.title).toBe(
      "Draft dashboard masterclass",
    );
    expect(
      activity.content.incompleteDrafts.find((row) => row.id === draft.id)
        ?.missing,
    ).toEqual(expect.arrayContaining(["обложка", "описание", "уроки"]));
    expect(activity.users.recent[0]?.email).toBe(session.user.email);
    expect(
      activity.users.registrationsDaily.reduce(
        (total, row) => total + row.count,
        0,
      ),
    ).toBeGreaterThanOrEqual(1);
    expect(activity.access.recentActivationCodes[0]?.email).toBe(
      "buyer@test.local",
    );
    expect(activity.access.topSources[0]).toMatchObject({
      source: "pinterest",
      total: 1,
    });
    expect(activity.sales.recent[0]?.buyerEmail).toBe("buyer@test.local");
  });

  it("rejects non-admin callers", async () => {
    const session = await createSession(api.db);
    await expect(
      call(router.overview, undefined, { context: api.context(session) }),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});
