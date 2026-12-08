import { z } from "zod";

import { LEGACY_SUBTITLES_VIDEO_VERSION } from "../../../lib/subtitles";
import { adminProcedure } from "../../../orpc";

/**
 * Single masterclass with all lessons (ordered by sortOrder).
 *
 * @example client.admin.masterclasses.byId({ id })
 */
export const byId = adminProcedure
  .errors({ NOT_FOUND: { message: "Мастер-класс не найден" } })
  .input(z.object({ id: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const masterclass = await context.db.query.Masterclass.findFirst({
      where: (mc, { eq }) => eq(mc.id, input.id),
      with: {
        lessons: {
          orderBy: (lessons, { asc }) => [
            asc(lessons.sortOrder),
            asc(lessons.createdAt),
          ],
          with: {
            audioTracks: {
              orderBy: (tracks, { asc }) => [
                asc(tracks.sortOrder),
                asc(tracks.createdAt),
              ],
            },
            subtitleTracks: {
              orderBy: (tracks, { asc }) => [
                asc(tracks.sortOrder),
                asc(tracks.createdAt),
              ],
            },
          },
        },
      },
    });

    if (!masterclass) throw errors.NOT_FOUND();
    return {
      ...masterclass,
      lessons: masterclass.lessons.map((lesson) => ({
        ...lesson,
        subtitleVideoVersion:
          lesson.videoVersion ??
          (lesson.legacyVideoKey ? LEGACY_SUBTITLES_VIDEO_VERSION : null),
      })),
    };
  });
