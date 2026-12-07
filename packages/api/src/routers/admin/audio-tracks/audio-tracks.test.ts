import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { randomUUID } from "node:crypto";

import { call } from "@orpc/server";
import { eq, Lesson } from "@thestariva/db";

import { createSession, setupTestApi } from "../../../../test/helpers";
import { adminLessonsRouter as lessons } from "../lessons";
import { adminMasterclassesRouter as masterclasses } from "../masterclasses";
import { adminAudioTracksRouter as audioTracks } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

describe("admin.audioTracks", () => {
  it("starts an MP3 upload, exposes it in admin byId and queues packaging", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));
    const mc = await call(
      masterclasses.create,
      { slug: `audio-${randomUUID().slice(0, 8)}`, title: "Audio" },
      { context },
    );
    const lesson = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок" },
      { context },
    );

    const videoVersion = randomUUID();
    await api.db
      .update(Lesson)
      .set({
        videoStatus: "ready",
        videoSourceKey: `test/${lesson.id}/source.mp4`,
        videoVersion,
        hlsKey: `test/${lesson.id}/hls/${videoVersion}/master.m3u8`,
      })
      .where(eq(Lesson.id, lesson.id));

    const started = await call(
      audioTracks.start,
      {
        lessonId: lesson.id,
        language: "EN",
        contentType: "audio/mpeg",
        fileSizeBytes: 1024,
      },
      { context },
    );

    expect(started.track.language).toBe("en");
    expect(started.track.status).toBe("uploading");
    expect(started.uploadUrl).toContain("http");

    const detailed = await call(masterclasses.byId, { id: mc.id }, { context });
    expect(detailed.lessons[0]?.audioTracks).toHaveLength(1);
    expect(detailed.lessons[0]?.audioTracks[0]?.language).toBe("en");

    const completed = await call(
      audioTracks.complete,
      { lessonId: lesson.id, trackId: started.track.id },
      { context },
    );
    expect(completed.status).toBe("processing");

    const [dirtyLesson] = await api.db
      .select()
      .from(Lesson)
      .where(eq(Lesson.id, lesson.id));
    expect(dirtyLesson.videoStatus).toBe("processing");
    expect(dirtyLesson.mediaRevision).toBe(1);
    expect(dirtyLesson.hlsKey).toContain(videoVersion);
  });

  it("rejects Russian as an alternate track and duplicate languages", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));
    const mc = await call(
      masterclasses.create,
      { slug: `audio-dup-${randomUUID().slice(0, 8)}`, title: "Audio" },
      { context },
    );
    const lesson = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок" },
      { context },
    );

    await expect(
      call(
        audioTracks.start,
        {
          lessonId: lesson.id,
          language: "ru",
          contentType: "audio/mpeg",
          fileSizeBytes: 1024,
        },
        { context },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    await expect(
      call(
        audioTracks.start,
        {
          lessonId: lesson.id,
          language: "ru-RU",
          contentType: "audio/mpeg",
          fileSizeBytes: 1024,
        },
        { context },
      ),
    ).rejects.toMatchObject({ code: "BAD_REQUEST" });

    await call(
      audioTracks.start,
      {
        lessonId: lesson.id,
        language: "en",
        contentType: "audio/mpeg",
        fileSizeBytes: 1024,
      },
      { context },
    );
    await expect(
      call(
        audioTracks.start,
        {
          lessonId: lesson.id,
          language: "en",
          contentType: "audio/mpeg",
          fileSizeBytes: 1024,
        },
        { context },
      ),
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });
});
