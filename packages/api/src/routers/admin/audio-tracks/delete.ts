import { logger } from "@thestariva/config";
import { and, eq, LessonAudioTrack } from "@thestariva/db";
import { deleteObject } from "@thestariva/storage";
import { z } from "zod";

import { adminProcedure } from "../../../orpc";
import { queueMediaPackageRebuild } from "./shared";

/**
 * Delete an alternative-language MP3 and remove it from the regenerated HLS
 * master playlist. Already encoded immutable audio segments may remain in
 * storage briefly as orphan objects; playback stops referencing them
 * immediately after the rebuild.
 *
 * @example client.admin.audioTracks.delete({ lessonId, trackId })
 */
export const deleteAudioTrack = adminProcedure
  .errors({ NOT_FOUND: { message: "Аудиодорожка не найдена" } })
  .input(z.object({ lessonId: z.uuid(), trackId: z.uuid() }))
  .handler(async ({ context, input, errors }) => {
    const [track] = await context.db
      .delete(LessonAudioTrack)
      .where(
        and(
          eq(LessonAudioTrack.id, input.trackId),
          eq(LessonAudioTrack.lessonId, input.lessonId),
        ),
      )
      .returning();

    if (!track) throw errors.NOT_FOUND();

    try {
      await deleteObject(track.sourceKey);
    } catch (error) {
      logger.error("admin.audio_tracks.source_delete_failed", error, {
        lessonId: input.lessonId,
        trackId: input.trackId,
        key: track.sourceKey,
      });
    }

    await queueMediaPackageRebuild(context.db, input.lessonId);
    return { success: true };
  });
