import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import { call } from "@orpc/server";
import { eq, Lesson, LessonSubtitleTrack } from "@thestariva/db";

import { createSession, setupTestApi } from "../../../../test/helpers";
import { LEGACY_SUBTITLES_VIDEO_VERSION } from "../../../lib/subtitles";
import { adminLessonsRouter as lessons } from "../lessons";
import { adminMasterclassesRouter as masterclasses } from "../masterclasses";
import { adminSubtitleTracksRouter as subtitleTracks } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

async function createLesson(context: Awaited<ReturnType<typeof api.context>>) {
  const mc = await call(
    masterclasses.create,
    { slug: `subs-${randomUUID().slice(0, 8)}`, title: "Subtitles" },
    { context },
  );
  const lesson = await call(
    lessons.create,
    { masterclassId: mc.id, title: "Урок" },
    { context },
  );
  return { mc, lesson };
}

describe("admin.subtitleTracks", () => {
  it("starts uploads for current and legacy videos and exposes them in byId", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));
    const { mc, lesson } = await createLesson(context);
    const videoVersion = randomUUID();
    await api.db
      .update(Lesson)
      .set({ videoStatus: "ready", videoVersion })
      .where(eq(Lesson.id, lesson.id));

    const started = await call(
      subtitleTracks.start,
      {
        lessonId: lesson.id,
        expectedVideoVersion: videoVersion,
        language: "EN",
        format: "srt",
        contentType: "text/plain",
        fileSizeBytes: 1024,
      },
      { context },
    );
    expect(started.track.language).toBe("en");
    expect(started.track.videoVersion).toBe(videoVersion);
    expect(started.track.vttKey).toEndWith(".vtt");
    expect(started.uploadUrl).toContain("http");

    const detailed = await call(masterclasses.byId, { id: mc.id }, { context });
    expect(detailed.lessons[0]?.subtitleTracks).toHaveLength(1);
    expect(detailed.lessons[0]?.subtitleVideoVersion).toBe(videoVersion);

    const legacy = await createLesson(context);
    await api.db
      .update(Lesson)
      .set({ legacyVideoKey: "legacy/video.mp4" })
      .where(eq(Lesson.id, legacy.lesson.id));
    const legacyStarted = await call(
      subtitleTracks.start,
      {
        lessonId: legacy.lesson.id,
        expectedVideoVersion: LEGACY_SUBTITLES_VIDEO_VERSION,
        language: "es",
        format: "vtt",
        contentType: "text/vtt",
        fileSizeBytes: 1024,
      },
      { context },
    );
    expect(legacyStarted.track.videoVersion).toBe(
      LEGACY_SUBTITLES_VIDEO_VERSION,
    );
  });

  it("rejects deletion while conversion is processing", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));
    const { lesson } = await createLesson(context);
    const videoVersion = randomUUID();
    const trackId = randomUUID();
    await api.db
      .update(Lesson)
      .set({ videoStatus: "ready", videoVersion })
      .where(eq(Lesson.id, lesson.id));
    await api.db.insert(LessonSubtitleTrack).values({
      id: trackId,
      lessonId: lesson.id,
      language: "en",
      sourceKey: `subs/${trackId}-source.srt`,
      vttKey: `subs/${trackId}.vtt`,
      videoVersion,
      status: "processing",
    });

    await expect(
      call(
        subtitleTracks.delete,
        { lessonId: lesson.id, trackId },
        { context },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("rejects duplicates for the same language/version and lessons without video", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));
    const { lesson } = await createLesson(context);
    const videoVersion = randomUUID();
    await api.db
      .update(Lesson)
      .set({ videoStatus: "ready", videoVersion })
      .where(eq(Lesson.id, lesson.id));

    const input = {
      lessonId: lesson.id,
      expectedVideoVersion: videoVersion,
      language: "fr",
      format: "srt" as const,
      contentType: "text/plain",
      fileSizeBytes: 1024,
    };
    await call(subtitleTracks.start, input, { context });
    await expect(
      call(subtitleTracks.start, input, { context }),
    ).rejects.toMatchObject({ code: "CONFLICT" });

    const empty = await createLesson(context);
    await expect(
      call(
        subtitleTracks.start,
        { ...input, lessonId: empty.lesson.id, language: "en" },
        { context },
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });

    await expect(
      call(
        subtitleTracks.start,
        { ...input, expectedVideoVersion: randomUUID(), language: "de" },
        { context },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
