import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { call } from "@orpc/server";
import { eq, Lesson } from "@thestariva/db";

import { createSession, setupTestApi } from "../../../../test/helpers";
import { adminMasterclassesRouter as masterclasses } from "../masterclasses";
import { adminLessonsRouter as lessons } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

describe("admin.lessons", () => {
  it("creates lessons in order and reorders them", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));

    const mc = await call(
      masterclasses.create,
      { slug: "reorder-mc", title: "Reorder" },
      { context },
    );

    const first = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок 1" },
      { context },
    );
    const second = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок 2" },
      { context },
    );
    const third = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок 3" },
      { context },
    );

    expect(first.sortOrder).toBe(0);
    expect(second.sortOrder).toBe(1);
    expect(third.sortOrder).toBe(2);

    const reordered = await call(
      lessons.reorder,
      {
        masterclassId: mc.id,
        lessonIds: [third.id.toUpperCase(), first.id, second.id],
      },
      { context },
    );

    expect(reordered.map((l) => l.id)).toEqual([third.id, first.id, second.id]);
    expect(reordered.map((l) => l.sortOrder)).toEqual([0, 1, 2]);
  });

  it("maps a missing masterclass foreign key to NOT_FOUND", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));

    await expect(
      call(
        lessons.create,
        { masterclassId: crypto.randomUUID(), title: "Урок" },
        { context },
      ),
    ).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("rejects incomplete, duplicate and foreign reorder ids", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));

    const mc = await call(
      masterclasses.create,
      { slug: "reorder-validation-mc", title: "Reorder validation" },
      { context },
    );
    const first = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок 1" },
      { context },
    );
    const second = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок 2" },
      { context },
    );

    for (const lessonIds of [
      [first.id],
      [first.id, first.id],
      [first.id, crypto.randomUUID()],
    ]) {
      await expect(
        call(lessons.reorder, { masterclassId: mc.id, lessonIds }, { context }),
      ).rejects.toMatchObject({ code: "BAD_REQUEST" });
    }

    const reordered = await call(
      lessons.reorder,
      { masterclassId: mc.id, lessonIds: [second.id, first.id] },
      { context },
    );
    expect(reordered.map((l) => l.id)).toEqual([second.id, first.id]);
  });

  it("updates and deletes lessons", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));

    const mc = await call(
      masterclasses.create,
      { slug: "crud-mc", title: "Crud" },
      { context },
    );
    const lesson = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Старый" },
      { context },
    );

    const updated = await call(
      lessons.update,
      { id: lesson.id, title: "Новый" },
      { context },
    );
    expect(updated?.title).toBe("Новый");

    await call(lessons.delete, { id: lesson.id }, { context });

    const detailed = await call(masterclasses.byId, { id: mc.id }, { context });
    expect(detailed.lessons).toEqual([]);
  });

  it("requeues HLS packaging of a failed lesson video", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));

    const mc = await call(
      masterclasses.create,
      { slug: "retry-hls-mc", title: "Retry HLS" },
      { context },
    );
    const lesson = await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок" },
      { context },
    );
    const videoVersion = crypto.randomUUID();
    await api.db
      .update(Lesson)
      .set({
        videoStatus: "failed",
        videoError: "ffmpeg failed",
        videoSourceKey: `test/${videoVersion}`,
        videoVersion,
        mediaRevision: 3,
      })
      .where(eq(Lesson.id, lesson.id));

    const retried = await call(
      lessons.retryTranscode,
      { lessonId: lesson.id },
      { context },
    );

    expect(retried?.videoStatus).toBe("processing");
    expect(retried?.videoError).toBeNull();
    expect(retried?.mediaRevision).toBe(4);
  });

  it("cascades when the masterclass is deleted", async () => {
    const context = api.context(await createSession(api.db, { role: "admin" }));

    const mc = await call(
      masterclasses.create,
      { slug: "cascade-mc", title: "Cascade" },
      { context },
    );
    await call(
      lessons.create,
      { masterclassId: mc.id, title: "Урок" },
      { context },
    );
    await call(masterclasses.delete, { id: mc.id }, { context });

    const remaining = await api.db.query.Lesson.findMany({
      where: (l, { eq }) => eq(l.masterclassId, mc.id),
    });
    expect(remaining).toEqual([]);
  });
});
