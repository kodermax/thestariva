import type { db } from "@thestariva/db";
import { eq, LessonSubtitleTrack } from "@thestariva/db";
import {
  getObjectBytes,
  getObjectMetadata,
  uploadBufferToS3,
} from "@thestariva/storage";

import { subtitleToVtt } from "../../../lib/subtitles";

type Db = typeof db;

export const MAX_SUBTITLE_SIZE_BYTES = 5 * 1024 * 1024;

export function normalizeSubtitleLanguage(language: string) {
  return language.trim().toLowerCase();
}

export async function processSubtitleTrack(database: Db, trackId: string) {
  const [track] = await database
    .select()
    .from(LessonSubtitleTrack)
    .where(eq(LessonSubtitleTrack.id, trackId))
    .limit(1);
  if (!track) throw new Error("Subtitle track not found");

  try {
    const metadata = await getObjectMetadata(track.sourceKey);
    if (
      metadata.sizeBytes === null ||
      metadata.sizeBytes > MAX_SUBTITLE_SIZE_BYTES
    ) {
      throw new Error("Subtitle file exceeds the 5 MB limit");
    }
    const sourceBytes = await getObjectBytes(track.sourceKey);
    const source = new TextDecoder("utf-8", { fatal: true }).decode(
      sourceBytes,
    );
    const format = track.sourceKey.endsWith(".srt") ? "srt" : "vtt";
    const vtt = subtitleToVtt(source, format);
    if (!track.vttKey) throw new Error("Subtitle output key is missing");
    await uploadBufferToS3(track.vttKey, Buffer.from(vtt, "utf8"), {
      contentType: "text/vtt; charset=utf-8",
      cacheControl: "private, max-age=300",
    });
    const [ready] = await database
      .update(LessonSubtitleTrack)
      .set({ status: "ready", error: null })
      .where(eq(LessonSubtitleTrack.id, trackId))
      .returning();
    return ready;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await database
      .update(LessonSubtitleTrack)
      .set({ status: "failed", error: message.slice(0, 1000) })
      .where(eq(LessonSubtitleTrack.id, trackId));
    throw error;
  }
}
