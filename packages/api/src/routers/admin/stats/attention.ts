import {
  ActivationCode,
  and,
  desc,
  eq,
  gt,
  isNull,
  Lesson,
  LessonAudioTrack,
  LessonSubtitleTrack,
  Masterclass,
  sql,
} from "@thestariva/db";

import { adminProcedure } from "../../../orpc";

export type AttentionKind =
  | "lesson-video-failed"
  | "lesson-video-stuck"
  | "lesson-upload-stale"
  | "audio-track-failed"
  | "subtitle-track-failed"
  | "activation-code-unsent"
  | "masterclass-no-ready-lessons"
  | "masterclass-missing-cover"
  | "masterclass-missing-boosty-url";

export interface AttentionItem {
  id: string;
  kind: AttentionKind;
  severity: "error" | "warning";
  title: string;
  description: string;
  occurredAt: Date | null;
  masterclassId: string | null;
  lessonId: string | null;
}

const lessonMediaAge = sql`coalesce(${Lesson.updatedAt}, ${Lesson.createdAt})`;

const ffmpegDiagnosticLine =
  /error|failed|invalid|could not|no such|denied|unsupported|not found|unable/i;
const genericFfmpegFailure = /^conversion failed!?\.?$/i;

function multilineFfmpegDiagnostic(error: string): string {
  const lines = error
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const stderrLines = lines[0]?.startsWith("ffmpeg exited with")
    ? lines.slice(1)
    : lines;
  const errorLines = stderrLines.filter(
    (line) =>
      ffmpegDiagnosticLine.test(line) && !genericFfmpegFailure.test(line),
  );
  return (errorLines.length > 0 ? errorLines : stderrLines)
    .slice(-2)
    .join("; ");
}

function formatVideoError(error: string | null): string {
  if (!error) return "";
  const firstLine = error.split("\n", 1)[0]?.trim();
  if (!firstLine) return "";
  const detail = error.includes("\n")
    ? multilineFfmpegDiagnostic(error) || firstLine
    : firstLine;
  return ` Причина: ${detail.slice(0, 180)}`;
}

/**
 * Concrete objects that need an administrator's intervention: failed media,
 * stale uploads/processing, unfinished activation emails and broken published
 * masterclasses. Ordered newest first and capped for the dashboard.
 *
 * @example client.admin.stats.attention()
 */
export const attention = adminProcedure.handler(async ({ context }) => {
  const lessonColumns = {
    total: sql<number>`count(*) over()::int`,
    lessonId: Lesson.id,
    lessonTitle: Lesson.title,
    masterclassId: Masterclass.id,
    masterclassTitle: Masterclass.title,
    videoError: Lesson.videoError,
    updatedAt: Lesson.updatedAt,
    createdAt: Lesson.createdAt,
  };
  const masterclassColumns = {
    total: sql<number>`count(*) over()::int`,
    masterclassId: Masterclass.id,
    masterclassTitle: Masterclass.title,
    updatedAt: Masterclass.updatedAt,
    createdAt: Masterclass.createdAt,
  };

  const lessonQuery = () =>
    context.db
      .select(lessonColumns)
      .from(Lesson)
      .innerJoin(Masterclass, eq(Lesson.masterclassId, Masterclass.id))
      .orderBy(desc(Lesson.updatedAt))
      .limit(10);

  const masterclassQuery = () =>
    context.db
      .select(masterclassColumns)
      .from(Masterclass)
      .orderBy(desc(Masterclass.updatedAt))
      .limit(10);

  const [
    failedVideos,
    stuckVideos,
    staleUploads,
    failedAudioTracks,
    failedSubtitleTracks,
    unsentCodes,
    withoutReadyLessons,
    missingCover,
    missingBoostyUrl,
  ] = await Promise.all([
    lessonQuery().where(eq(Lesson.videoStatus, "failed")),
    lessonQuery().where(
      and(
        eq(Lesson.videoStatus, "processing"),
        sql`${lessonMediaAge} < now() - interval '2 hours'`,
      ),
    ),
    lessonQuery().where(
      and(
        eq(Lesson.videoStatus, "uploading"),
        sql`${lessonMediaAge} < now() - interval '24 hours'`,
      ),
    ),
    context.db
      .select({
        total: sql<number>`count(*) over()::int`,
        id: LessonAudioTrack.id,
        lessonId: Lesson.id,
        lessonTitle: Lesson.title,
        language: LessonAudioTrack.language,
        masterclassId: Masterclass.id,
        masterclassTitle: Masterclass.title,
        updatedAt: LessonAudioTrack.updatedAt,
        createdAt: LessonAudioTrack.createdAt,
      })
      .from(LessonAudioTrack)
      .innerJoin(Lesson, eq(LessonAudioTrack.lessonId, Lesson.id))
      .innerJoin(Masterclass, eq(Lesson.masterclassId, Masterclass.id))
      .where(eq(LessonAudioTrack.status, "failed"))
      .orderBy(desc(LessonAudioTrack.updatedAt))
      .limit(10),
    context.db
      .select({
        total: sql<number>`count(*) over()::int`,
        id: LessonSubtitleTrack.id,
        lessonId: Lesson.id,
        lessonTitle: Lesson.title,
        language: LessonSubtitleTrack.language,
        masterclassId: Masterclass.id,
        masterclassTitle: Masterclass.title,
        updatedAt: LessonSubtitleTrack.updatedAt,
        createdAt: LessonSubtitleTrack.createdAt,
      })
      .from(LessonSubtitleTrack)
      .innerJoin(Lesson, eq(LessonSubtitleTrack.lessonId, Lesson.id))
      .innerJoin(Masterclass, eq(Lesson.masterclassId, Masterclass.id))
      .where(eq(LessonSubtitleTrack.status, "failed"))
      .orderBy(desc(LessonSubtitleTrack.updatedAt))
      .limit(10),
    context.db
      .select({
        total: sql<number>`count(*) over()::int`,
        id: ActivationCode.id,
        email: ActivationCode.email,
        masterclassId: Masterclass.id,
        masterclassTitle: Masterclass.title,
        createdAt: ActivationCode.createdAt,
      })
      .from(ActivationCode)
      .innerJoin(Masterclass, eq(ActivationCode.masterclassId, Masterclass.id))
      .where(isNull(ActivationCode.sentAt))
      .orderBy(desc(ActivationCode.createdAt))
      .limit(10),
    context.db
      .select(masterclassColumns)
      .from(Masterclass)
      .leftJoin(
        Lesson,
        and(
          eq(Lesson.masterclassId, Masterclass.id),
          eq(Lesson.videoStatus, "ready"),
        ),
      )
      .where(eq(Masterclass.status, "published"))
      .groupBy(Masterclass.id)
      .having(sql`count(${Lesson.id}) = 0`)
      .limit(10),
    masterclassQuery().where(
      and(eq(Masterclass.status, "published"), isNull(Masterclass.coverUrl)),
    ),
    masterclassQuery().where(
      and(
        eq(Masterclass.status, "published"),
        gt(Masterclass.priceCents, 0),
        isNull(Masterclass.boostyUrl),
      ),
    ),
  ]);

  const lessonItems = (
    rows: typeof failedVideos,
    kind: AttentionKind,
    severity: AttentionItem["severity"],
    description: (row: (typeof rows)[number]) => string,
  ): AttentionItem[] =>
    rows.map((row) => ({
      id: `${kind}-${row.lessonId}`,
      kind,
      severity,
      title: row.lessonTitle,
      description: description(row),
      occurredAt: row.updatedAt ?? row.createdAt,
      masterclassId: row.masterclassId,
      lessonId: row.lessonId,
    }));

  const masterclassItems = (
    rows: typeof missingCover,
    kind: AttentionKind,
    severity: AttentionItem["severity"],
    text: string,
  ): AttentionItem[] =>
    rows.map((row) => ({
      id: `${kind}-${row.masterclassId}`,
      kind,
      severity,
      title: row.masterclassTitle,
      description: text,
      occurredAt: row.updatedAt ?? row.createdAt,
      masterclassId: row.masterclassId,
      lessonId: null,
    }));

  const items: AttentionItem[] = [
    ...lessonItems(
      failedVideos,
      "lesson-video-failed",
      "error",
      (row) =>
        `Ошибка обработки видео в «${row.masterclassTitle}».${formatVideoError(row.videoError)}`,
    ),
    ...lessonItems(
      stuckVideos,
      "lesson-video-stuck",
      "warning",
      (row) =>
        `Видео обрабатывается дольше двух часов в «${row.masterclassTitle}».`,
    ),
    ...lessonItems(
      staleUploads,
      "lesson-upload-stale",
      "warning",
      (row) =>
        `Загрузка видео не завершена больше суток в «${row.masterclassTitle}».`,
    ),
    ...failedAudioTracks.map((row) => ({
      id: `audio-track-failed-${row.id}`,
      kind: "audio-track-failed" as const,
      severity: "error" as const,
      title: row.lessonTitle,
      description: `Ошибка обработки аудиодорожки ${row.language} в «${row.masterclassTitle}».`,
      occurredAt: row.updatedAt ?? row.createdAt,
      masterclassId: row.masterclassId,
      lessonId: row.lessonId,
    })),
    ...failedSubtitleTracks.map((row) => ({
      id: `subtitle-track-failed-${row.id}`,
      kind: "subtitle-track-failed" as const,
      severity: "error" as const,
      title: row.lessonTitle,
      description: `Ошибка обработки субтитров ${row.language} в «${row.masterclassTitle}».`,
      occurredAt: row.updatedAt ?? row.createdAt,
      masterclassId: row.masterclassId,
      lessonId: row.lessonId,
    })),
    ...unsentCodes.map((row) => ({
      id: `activation-code-unsent-${row.id}`,
      kind: "activation-code-unsent" as const,
      severity: "warning" as const,
      title: row.masterclassTitle,
      description: `Код для ${row.email} создан, но письмо ещё не отправлено.`,
      occurredAt: row.createdAt,
      masterclassId: row.masterclassId,
      lessonId: null,
    })),
    ...masterclassItems(
      withoutReadyLessons,
      "masterclass-no-ready-lessons",
      "error",
      "Опубликованный мастер-класс не содержит готовых видеоуроков.",
    ),
    ...masterclassItems(
      missingCover,
      "masterclass-missing-cover",
      "warning",
      "У опубликованного мастер-класса нет обложки.",
    ),
    ...masterclassItems(
      missingBoostyUrl,
      "masterclass-missing-boosty-url",
      "error",
      "У платного опубликованного мастер-класса нет ссылки Boosty.",
    ),
  ];

  items.sort((a, b) => {
    const aTime = a.occurredAt?.getTime() ?? 0;
    const bTime = b.occurredAt?.getTime() ?? 0;
    return bTime - aTime;
  });

  const total =
    (failedVideos[0]?.total ?? 0) +
    (stuckVideos[0]?.total ?? 0) +
    (staleUploads[0]?.total ?? 0) +
    (failedAudioTracks[0]?.total ?? 0) +
    (failedSubtitleTracks[0]?.total ?? 0) +
    (unsentCodes[0]?.total ?? 0) +
    (withoutReadyLessons[0]?.total ?? 0) +
    (missingCover[0]?.total ?? 0) +
    (missingBoostyUrl[0]?.total ?? 0);

  return {
    total,
    items: items.slice(0, 20),
  };
});
