import { and, asc, eq, LessonSubtitleTrack } from "@thestariva/db";
import { z } from "zod";

import { getLessonAccess } from "../../lib/masterclass-access";
import { createMediaToken } from "../../lib/media-token";
import { LEGACY_SUBTITLES_VIDEO_VERSION } from "../../lib/subtitles";
import { protectedProcedure } from "../../orpc";

/**
 * Returns a short-lived playback descriptor for one lesson. Storage keys stay
 * server-side: HLS goes through the entitlement-checking media proxy, while
 * legacy mp4s are redirected only after the same check.
 *
 * @example client.masterclass.playback({ lessonId })
 */
export const playback = protectedProcedure
  .errors({
    NOT_FOUND: { message: "Урок не найден" },
    FORBIDDEN: { message: "Этот урок пока недоступен вашему аккаунту" },
    CONFLICT: { message: "Видео ещё обрабатывается" },
  })
  .input(z.object({ lessonId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const access = await getLessonAccess(
      context.db,
      context.session.user.id,
      input.lessonId,
    );
    if (access?.masterclass.status !== "published") {
      throw errors.NOT_FOUND();
    }
    if (!access.canWatch) throw errors.FORBIDDEN();

    const { lesson, masterclass } = access;
    const token = createMediaToken({
      lessonId: lesson.id,
      userId: context.session.user.id,
      masterclassId: masterclass.id,
      videoVersion: lesson.videoVersion ?? "legacy",
    });

    const subtitleVideoVersion =
      lesson.hlsKey && lesson.videoVersion
        ? lesson.videoVersion
        : lesson.legacyVideoKey
          ? LEGACY_SUBTITLES_VIDEO_VERSION
          : null;
    const subtitleRows = subtitleVideoVersion
      ? await context.db
          .select({
            id: LessonSubtitleTrack.id,
            language: LessonSubtitleTrack.language,
          })
          .from(LessonSubtitleTrack)
          .where(
            and(
              eq(LessonSubtitleTrack.lessonId, lesson.id),
              eq(LessonSubtitleTrack.videoVersion, subtitleVideoVersion),
              eq(LessonSubtitleTrack.status, "ready"),
            ),
          )
          .orderBy(
            asc(LessonSubtitleTrack.sortOrder),
            asc(LessonSubtitleTrack.createdAt),
          )
      : [];
    const subtitles = subtitleRows.map((track) => ({
      id: track.id,
      language: track.language,
      label: track.language.toUpperCase(),
      url: `/api/media/lessons/${lesson.id}/subtitles/${track.id}.vtt?token=${token}`,
    }));

    const userLanguage = (context.session.user as { language?: unknown })
      .language;
    const preferredAudioLanguage =
      typeof userLanguage === "string" && userLanguage.trim()
        ? userLanguage.trim().toLowerCase()
        : "en";

    // Keep the last coherent package watchable while alternate audio is being
    // rebuilt. New video uploads clear hlsKey, so they still correctly show as
    // processing; audio-only rebuilds keep it and must not interrupt students.
    if (lesson.hlsKey && lesson.videoVersion) {
      const hlsPrefix = `masterclasses/${masterclass.id}/lessons/${lesson.id}/hls/${lesson.videoVersion}/`;
      const hlsMasterPath = lesson.hlsKey.startsWith(hlsPrefix)
        ? lesson.hlsKey.slice(hlsPrefix.length)
        : "master.m3u8";
      return {
        kind: "hls" as const,
        url: `/api/media/lessons/${lesson.id}/hls/${hlsMasterPath}?token=${token}`,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        masterclassId: masterclass.id,
        masterclassSlug: masterclass.slug,
        masterclassTitle: masterclass.title,
        durationSec: lesson.durationSec,
        preferredAudioLanguage,
        subtitles,
      };
    }

    if (lesson.legacyVideoKey) {
      return {
        kind: "mp4" as const,
        url: `/api/media/lessons/${lesson.id}/video?token=${token}`,
        lessonId: lesson.id,
        lessonTitle: lesson.title,
        masterclassId: masterclass.id,
        masterclassSlug: masterclass.slug,
        masterclassTitle: masterclass.title,
        durationSec: lesson.durationSec,
        subtitles,
      };
    }

    throw errors.CONFLICT();
  });
