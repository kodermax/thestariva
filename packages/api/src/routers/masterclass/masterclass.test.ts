import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { call } from "@orpc/server";
import {
  ActivationCode,
  eq,
  Lesson,
  LessonSubtitleTrack,
  Masterclass,
} from "@thestariva/db";

import { createSession, setupTestApi } from "../../../test/helpers";
import { LEGACY_SUBTITLES_VIDEO_VERSION } from "../../lib/subtitles";
import { masterclassRouter as router } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

async function createMasterclass(input: {
  slug: string;
  priceCents: number;
  releaseAt?: Date | null;
}) {
  const [masterclass] = await api.db
    .insert(Masterclass)
    .values({
      slug: input.slug,
      title: `Masterclass ${input.slug}`,
      status: "published",
      priceCents: input.priceCents,
      releaseAt: input.releaseAt ?? null,
      briefHowTo: "Secret paid instructions",
      materialFiles: [{ key: "briefs/secret.pdf", label: "Secret PDF" }],
    })
    .returning();
  if (!masterclass) throw new Error("masterclass insert failed");

  const [lesson] = await api.db
    .insert(Lesson)
    .values({
      masterclassId: masterclass.id,
      title: "First lesson",
      free: true,
      durationSec: 600,
      legacyVideoKey: `workshops/${input.slug}/lesson.mp4`,
    })
    .returning();
  if (!lesson) throw new Error("lesson insert failed");

  return { masterclass, lesson };
}

describe("masterclass.catalog", () => {
  it("rejects anonymous callers", async () => {
    await expect(
      call(router.catalog, undefined, { context: api.context() }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("returns access state and progress for published masterclasses", async () => {
    const session = await createSession(api.db);
    const free = await createMasterclass({ slug: "free-belt", priceCents: 0 });
    await createMasterclass({ slug: "paid-tree", priceCents: 900 });

    await call(
      router.enrollFree,
      { masterclassId: free.masterclass.id },
      { context: api.context(session) },
    );
    await call(
      router.updateProgress,
      { lessonId: free.lesson.id, positionSec: 610, durationSec: 600 },
      { context: api.context(session) },
    );

    const catalog = await call(router.catalog, undefined, {
      context: api.context(session),
    });
    const freeRow = catalog.find((row) => row.slug === "free-belt");
    const paidRow = catalog.find((row) => row.slug === "paid-tree");

    expect(freeRow).toMatchObject({
      access: "owned",
      enrolled: true,
      progress: { completedLessons: 1, percent: 100 },
    });
    expect(paidRow).toMatchObject({ access: "locked", enrolled: false });
  });
});

describe("masterclass.bySlug", () => {
  it("hides paid briefs before activation and unlocks them after redeem", async () => {
    const session = await createSession(api.db);
    const { masterclass } = await createMasterclass({
      slug: "paid-access",
      priceCents: 1200,
    });
    await api.db.insert(ActivationCode).values({
      code: "K7PX-9M2W",
      masterclassId: masterclass.id,
      email: session.user.email,
    });

    const locked = await call(
      router.bySlug,
      { slug: "paid-access" },
      { context: api.context(session) },
    );
    expect(locked.brief).toBeNull();
    expect(locked.lessons[0]).toMatchObject({ free: true, canWatch: true });

    const redeemed = await call(
      router.redeemCode,
      { code: "k7px-9m2w" },
      { context: api.context(session) },
    );
    expect(redeemed.masterclass.slug).toBe("paid-access");

    const unlocked = await call(
      router.bySlug,
      { slug: "paid-access" },
      { context: api.context(session) },
    );
    expect(unlocked.access).toMatchObject({
      enrolled: true,
      hasFullAccess: true,
    });
    expect(unlocked.brief?.files[0]?.label).toBe("Secret PDF");
  });

  it("does not let another account redeem the same code", async () => {
    const first = await createSession(api.db);
    const second = await createSession(api.db);
    const { masterclass } = await createMasterclass({
      slug: "single-use-code",
      priceCents: 1200,
    });
    await api.db.insert(ActivationCode).values({
      code: "ABCD-EFGH",
      masterclassId: masterclass.id,
      email: first.user.email,
    });

    await call(
      router.redeemCode,
      { code: "ABCD-EFGH" },
      { context: api.context(first) },
    );
    await expect(
      call(
        router.redeemCode,
        { code: "ABCD-EFGH" },
        { context: api.context(second) },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("keeps a code burned when the owner account was deleted", async () => {
    const session = await createSession(api.db);
    const { masterclass } = await createMasterclass({
      slug: "deleted-owner",
      priceCents: 1200,
    });
    await api.db.insert(ActivationCode).values({
      code: "GONE-OWNER",
      masterclassId: masterclass.id,
      email: "deleted@test.local",
      redeemedAt: new Date(),
      redeemedByUserId: null,
    });

    await expect(
      call(
        router.redeemCode,
        { code: "GONE-OWNER" },
        { context: api.context(session) },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("resumes the most recently watched unfinished lesson", async () => {
    const session = await createSession(api.db);
    const { masterclass, lesson } = await createMasterclass({
      slug: "resume-order",
      priceCents: 0,
    });
    const [secondLesson] = await api.db
      .insert(Lesson)
      .values({
        masterclassId: masterclass.id,
        title: "Second lesson",
        sortOrder: 1,
        durationSec: 600,
        legacyVideoKey: "workshops/resume-order/lesson-2.mp4",
      })
      .returning();
    if (!secondLesson) throw new Error("lesson insert failed");

    const context = api.context(session);
    await call(
      router.updateProgress,
      { lessonId: secondLesson.id, positionSec: 42 },
      { context },
    );

    const detail = await call(
      router.bySlug,
      { slug: "resume-order" },
      { context },
    );
    expect(detail.progress.nextLessonId).toBe(secondLesson.id);

    const catalog = await call(router.catalog, undefined, { context });
    const row = catalog.find((entry) => entry.id === masterclass.id);
    expect(row?.progress.nextLessonId).toBe(secondLesson.id);
    expect(row?.progress.resumePositionSec).toBe(42);

    // Without any saved viewing the first unfinished lesson wins.
    const fresh = await createSession(api.db);
    const freshDetail = await call(
      router.bySlug,
      { slug: "resume-order" },
      { context: api.context(fresh) },
    );
    expect(freshDetail.progress.nextLessonId).toBe(lesson.id);
  });
});

describe("masterclass playback and progress", () => {
  it("returns a proxied legacy mp4 descriptor only when the lesson is watchable", async () => {
    const session = await createSession(api.db);
    const { lesson } = await createMasterclass({
      slug: "watch-me",
      priceCents: 0,
    });

    const playback = await call(
      router.playback,
      { lessonId: lesson.id },
      { context: api.context(session) },
    );
    expect(playback.kind).toBe("mp4");
    expect(playback.url).toContain(`/api/media/lessons/${lesson.id}/video`);
    expect(playback.url).toContain("token=");
  });

  it("keeps HLS watchable during audio rebuilds and returns the account language", async () => {
    const session = await createSession(api.db);
    (session.user as { language?: string }).language = "es";
    const { lesson } = await createMasterclass({
      slug: "audio-rebuild-watch",
      priceCents: 0,
    });
    const videoVersion = crypto.randomUUID();
    await api.db
      .update(Lesson)
      .set({
        videoStatus: "processing",
        videoVersion,
        videoSourceKey: `sources/${videoVersion}.mp4`,
        hlsKey: `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/hls/${videoVersion}/master-r3.m3u8`,
      })
      .where(eq(Lesson.id, lesson.id));

    const playback = await call(
      router.playback,
      { lessonId: lesson.id },
      { context: api.context(session) },
    );

    expect(playback.kind).toBe("hls");
    expect(playback.url).toContain("/hls/master-r3.m3u8?token=");
    expect(playback.preferredAudioLanguage).toBe("es");
  });

  it("returns only ready subtitles for the active video version", async () => {
    const session = await createSession(api.db);
    const { lesson } = await createMasterclass({
      slug: "subtitle-version-filter",
      priceCents: 0,
    });
    const videoVersion = crypto.randomUUID();
    const staleVersion = crypto.randomUUID();
    await api.db
      .update(Lesson)
      .set({
        videoStatus: "ready",
        videoVersion,
        hlsKey: `masterclasses/${lesson.masterclassId}/lessons/${lesson.id}/hls/${videoVersion}/master-r1.m3u8`,
      })
      .where(eq(Lesson.id, lesson.id));
    await api.db.insert(LessonSubtitleTrack).values([
      {
        lessonId: lesson.id,
        language: "en",
        sourceKey: "subs/en-source.srt",
        vttKey: "subs/en.vtt",
        videoVersion,
        status: "ready",
      },
      {
        lessonId: lesson.id,
        language: "fr",
        sourceKey: "subs/fr-source.srt",
        vttKey: "subs/fr.vtt",
        videoVersion: staleVersion,
        status: "ready",
      },
      {
        lessonId: lesson.id,
        language: "es",
        sourceKey: "subs/es-source.srt",
        vttKey: "subs/es.vtt",
        videoVersion,
        status: "failed",
      },
    ]);

    const playback = await call(
      router.playback,
      { lessonId: lesson.id },
      { context: api.context(session) },
    );
    expect(playback.kind).toBe("hls");
    expect(playback.subtitles).toHaveLength(1);
    expect(playback.subtitles[0]).toMatchObject({ language: "en" });
    expect(playback.subtitles[0]?.url).toContain(
      `/api/media/lessons/${lesson.id}/subtitles/`,
    );
    expect(playback.subtitles[0]?.url).toContain(".vtt?token=");
  });

  it("returns legacy subtitles for unmigrated mp4 lessons", async () => {
    const session = await createSession(api.db);
    const { lesson } = await createMasterclass({
      slug: "legacy-subtitles",
      priceCents: 0,
    });
    await api.db.insert(LessonSubtitleTrack).values({
      lessonId: lesson.id,
      language: "en",
      sourceKey: "subs/legacy-en-source.srt",
      vttKey: "subs/legacy-en.vtt",
      videoVersion: LEGACY_SUBTITLES_VIDEO_VERSION,
      status: "ready",
    });

    const playback = await call(
      router.playback,
      { lessonId: lesson.id },
      { context: api.context(session) },
    );
    expect(playback.kind).toBe("mp4");
    expect(playback.subtitles.map((track) => track.language)).toEqual(["en"]);
  });

  it("uses legacy subtitles when playback falls back to the legacy mp4", async () => {
    const session = await createSession(api.db);
    const { lesson } = await createMasterclass({
      slug: "legacy-fallback-subtitles",
      priceCents: 0,
    });
    const interruptedVideoVersion = crypto.randomUUID();
    await api.db
      .update(Lesson)
      .set({ videoVersion: interruptedVideoVersion })
      .where(eq(Lesson.id, lesson.id));
    await api.db.insert(LessonSubtitleTrack).values([
      {
        lessonId: lesson.id,
        language: "en",
        sourceKey: "subs/fallback-en-source.srt",
        vttKey: "subs/fallback-en.vtt",
        videoVersion: LEGACY_SUBTITLES_VIDEO_VERSION,
        status: "ready",
      },
      {
        lessonId: lesson.id,
        language: "fr",
        sourceKey: "subs/fallback-fr-source.srt",
        vttKey: "subs/fallback-fr.vtt",
        videoVersion: interruptedVideoVersion,
        status: "ready",
      },
    ]);

    const playback = await call(
      router.playback,
      { lessonId: lesson.id },
      { context: api.context(session) },
    );
    expect(playback.kind).toBe("mp4");
    expect(playback.subtitles.map((track) => track.language)).toEqual(["en"]);
  });

  it("creates a free enrollment lazily and keeps completion sticky", async () => {
    const session = await createSession(api.db);
    const { masterclass, lesson } = await createMasterclass({
      slug: "sticky-progress",
      priceCents: 0,
    });
    const context = api.context(session);

    const completed = await call(
      router.updateProgress,
      { lessonId: lesson.id, positionSec: 590, durationSec: 600 },
      { context },
    );
    expect(completed.completed).toBe(true);

    const rewound = await call(
      router.updateProgress,
      { lessonId: lesson.id, positionSec: 10, durationSec: 600 },
      { context },
    );
    expect(rewound).toMatchObject({ positionSec: 10, completed: true });

    const catalog = await call(router.catalog, undefined, { context });
    expect(
      catalog.find((row) => row.id === masterclass.id)?.progress,
    ).toMatchObject({ completedLessons: 1, percent: 100 });
  });

  it("rejects progress on unreleased masterclasses", async () => {
    const session = await createSession(api.db);
    const { lesson } = await createMasterclass({
      slug: "future-class",
      priceCents: 0,
      releaseAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    await expect(
      call(
        router.updateProgress,
        { lessonId: lesson.id, positionSec: 10 },
        { context: api.context(session) },
      ),
    ).rejects.toMatchObject({ code: "FORBIDDEN" });
  });
});

describe("masterclass.watchHistory", () => {
  it("rejects anonymous callers", async () => {
    await expect(
      call(router.watchHistory, undefined, { context: api.context() }),
    ).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("returns recently watched lessons with progress, newest first", async () => {
    const session = await createSession(api.db);
    const first = await createMasterclass({
      slug: "history-one",
      priceCents: 0,
    });
    const second = await createMasterclass({
      slug: "history-two",
      priceCents: 0,
    });
    const context = api.context(session);

    await call(
      router.updateProgress,
      { lessonId: first.lesson.id, positionSec: 300, durationSec: 600 },
      { context },
    );
    await call(
      router.updateProgress,
      { lessonId: second.lesson.id, positionSec: 610, durationSec: 600 },
      { context },
    );

    const history = await call(router.watchHistory, undefined, { context });
    expect(history).toHaveLength(2);
    expect(history[0]).toMatchObject({
      lessonId: second.lesson.id,
      slug: "history-two",
      percent: 100,
      completed: true,
    });
    expect(history[1]).toMatchObject({
      lessonId: first.lesson.id,
      slug: "history-one",
      percent: 50,
      completed: false,
    });
  });

  it("omits lessons of non-published masterclasses", async () => {
    const session = await createSession(api.db);
    const { masterclass, lesson } = await createMasterclass({
      slug: "history-draft",
      priceCents: 0,
    });
    const context = api.context(session);

    await call(
      router.updateProgress,
      { lessonId: lesson.id, positionSec: 120, durationSec: 600 },
      { context },
    );
    await api.db
      .update(Masterclass)
      .set({ status: "draft" })
      .where(eq(Masterclass.id, masterclass.id));

    const history = await call(router.watchHistory, undefined, { context });
    expect(history.find((row) => row.lessonId === lesson.id)).toBeUndefined();
  });
});
