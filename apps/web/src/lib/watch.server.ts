import "server-only";

import {
  and,
  asc,
  db,
  eq,
  inArray,
  Lesson,
  LessonProgress,
  LessonSubtitleTrack,
  Masterclass,
  MasterclassEnrollment,
  sql,
} from "@thestariva/db";

import type { Locale } from "~/i18n/routing";
import { createMediaToken } from "~/lib/media-token";

/** Version key used for subtitles attached to unmigrated legacy MP4 lessons. */
const LEGACY_SUBTITLES_VIDEO_VERSION = "00000000-0000-0000-0000-000000000000";

function isMasterclassReleased(
  masterclass: { releaseAt: Date | null },
  now = new Date(),
) {
  return !masterclass.releaseAt || masterclass.releaseAt <= now;
}

interface LessonAccess {
  lesson: typeof Lesson.$inferSelect;
  masterclass: typeof Masterclass.$inferSelect;
  enrollment: typeof MasterclassEnrollment.$inferSelect | null;
  isReleased: boolean;
  canWatch: boolean;
  hasFullAccess: boolean;
}

/**
 * Resolves one lesson with its masterclass and the caller's enrollment in a
 * single query, then applies the central access rule:
 * full access = enrolled student or free masterclass; individual lessons can
 * additionally be marked as free previews.
 */
async function getLessonAccess(
  userId: string,
  lessonId: string,
): Promise<LessonAccess | null> {
  const [row] = await db
    .select({
      lesson: Lesson,
      masterclass: Masterclass,
      enrollment: MasterclassEnrollment,
    })
    .from(Lesson)
    .innerJoin(Masterclass, eq(Lesson.masterclassId, Masterclass.id))
    .leftJoin(
      MasterclassEnrollment,
      and(
        eq(MasterclassEnrollment.masterclassId, Masterclass.id),
        eq(MasterclassEnrollment.userId, userId),
      ),
    )
    .where(eq(Lesson.id, lessonId))
    .limit(1);

  if (!row) return null;

  const enrollment = row.enrollment?.id ? row.enrollment : null;
  const isReleased = isMasterclassReleased(row.masterclass);
  const hasFullAccess = row.masterclass.priceCents === 0 || enrollment !== null;
  const canWatch =
    row.masterclass.status === "published" &&
    isReleased &&
    (hasFullAccess || row.lesson.free);

  return {
    lesson: row.lesson,
    masterclass: row.masterclass,
    enrollment,
    isReleased,
    canWatch,
    hasFullAccess,
  };
}

export type PlaybackData = {
  kind: "hls" | "mp4";
  url: string;
  lessonId: string;
  durationSec: number | null;
  preferredAudioLanguage: string;
  subtitles: { id: string; language: string; label: string; url: string }[];
};

export type PlaybackResult =
  | { status: "ok"; playback: PlaybackData }
  | { status: "notFound" | "forbidden" | "processing" };

/**
 * Short-lived playback descriptor for one lesson. Storage keys stay
 * server-side: HLS goes through the entitlement-checking media proxy, while
 * legacy mp4s are redirected only after the same check.
 */
export async function getPlayback(
  userId: string,
  lessonId: string,
  userLanguage?: string | null,
): Promise<PlaybackResult> {
  const access = await getLessonAccess(userId, lessonId);
  if (access?.masterclass.status !== "published") return { status: "notFound" };
  if (!access.canWatch) return { status: "forbidden" };

  const { lesson, masterclass } = access;
  const token = createMediaToken({
    lessonId: lesson.id,
    userId,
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
    ? await db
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

  const preferredAudioLanguage = userLanguage?.trim().toLowerCase() || "en";

  // Keep the last coherent package watchable while alternate audio is being
  // rebuilt. New video uploads clear hlsKey, so they still correctly show as
  // processing; audio-only rebuilds keep it and must not interrupt students.
  if (lesson.hlsKey && lesson.videoVersion) {
    const hlsPrefix = `masterclasses/${masterclass.id}/lessons/${lesson.id}/hls/${lesson.videoVersion}/`;
    const hlsMasterPath = lesson.hlsKey.startsWith(hlsPrefix)
      ? lesson.hlsKey.slice(hlsPrefix.length)
      : "master.m3u8";
    return {
      status: "ok",
      playback: {
        kind: "hls",
        url: `/api/media/lessons/${lesson.id}/hls/${hlsMasterPath}?token=${token}`,
        lessonId: lesson.id,
        durationSec: lesson.durationSec,
        preferredAudioLanguage,
        subtitles,
      },
    };
  }

  if (lesson.legacyVideoKey) {
    return {
      status: "ok",
      playback: {
        kind: "mp4",
        url: `/api/media/lessons/${lesson.id}/video?token=${token}`,
        lessonId: lesson.id,
        durationSec: lesson.durationSec,
        preferredAudioLanguage,
        subtitles,
      },
    };
  }

  return { status: "processing" };
}

type TranslationLocale = "fr" | "es" | "ru" | "de";

interface MasterclassTranslationFields {
  title?: string;
  subtitle?: string;
  description?: string;
  whatYouLearn?: string[];
  materials?: string[];
  briefHowTo?: string;
}

function materialUrl(key: string) {
  if (key.startsWith("https://")) return key;
  // Imported PDFs predate object storage and are still served by the legacy
  // CDN. New storage-native material delivery should replace this fallback
  // together with the video migration.
  return `https://cdn.stariva.ru/${key.replace(/^\/+/, "")}`;
}

interface WatchLesson {
  id: string;
  number: number;
  title: string;
  description: string;
  free: boolean;
  durationSec: number | null;
  videoStatus: string;
  canWatch: boolean;
  locked: boolean;
  positionSec: number;
  completed: boolean;
}

export interface WatchMasterclass {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  coverUrl: string | null;
  whatYouLearn: string[];
  materials: string[];
  isReleased: boolean;
  releaseAt: Date | null;
  hasFullAccess: boolean;
  hasMaterialFiles: boolean;
  hasSupportChat: boolean;
  supportChatUrl: string | null;
  brief: {
    howTo: string;
    files: { label: string; url: string }[];
  } | null;
  lessons: WatchLesson[];
}

/**
 * Masterclass detail for the watch area: localized lesson titles, the
 * caller's progress and per-lesson watch access. Request-time private data —
 * never cached.
 */
export async function getWatchMasterclass(
  slug: string,
  userId: string,
  locale: Locale,
): Promise<WatchMasterclass | null> {
  const masterclass = await db.query.Masterclass.findFirst({
    where: (mc, { and: andOp, eq: eqOp }) =>
      andOp(eqOp(mc.slug, slug), eqOp(mc.status, "published")),
    with: {
      lessons: {
        orderBy: (lessons, { asc: ascOp }) => [
          ascOp(lessons.sortOrder),
          ascOp(lessons.createdAt),
        ],
      },
    },
  });
  if (!masterclass) return null;

  const lessonIds = masterclass.lessons.map((lesson) => lesson.id);
  const [enrollmentRows, progressRows] = await Promise.all([
    db
      .select()
      .from(MasterclassEnrollment)
      .where(
        and(
          eq(MasterclassEnrollment.masterclassId, masterclass.id),
          eq(MasterclassEnrollment.userId, userId),
        ),
      )
      .limit(1),
    lessonIds.length > 0
      ? db
          .select()
          .from(LessonProgress)
          .where(
            and(
              eq(LessonProgress.userId, userId),
              inArray(LessonProgress.lessonId, lessonIds),
            ),
          )
      : Promise.resolve([]),
  ]);

  const enrollment = enrollmentRows[0] ?? null;
  const progressByLesson = new Map(
    progressRows.map((progress) => [progress.lessonId, progress]),
  );
  const isReleased = isMasterclassReleased(masterclass);
  const hasFullAccess = masterclass.priceCents === 0 || enrollment !== null;
  const translationLocale = locale as TranslationLocale;
  const translation =
    locale === "en"
      ? undefined
      : (
          masterclass.translations as Partial<
            Record<TranslationLocale, MasterclassTranslationFields>
          >
        )[translationLocale];

  // Paid-only instructions and files are deliberately omitted until the
  // caller has full access — same rule as the oRPC student API.
  const brief =
    hasFullAccess && isReleased
      ? {
          howTo: translation?.briefHowTo ?? masterclass.briefHowTo,
          files: masterclass.materialFiles.map((file) => ({
            label: file.label,
            url: materialUrl(file.key),
          })),
        }
      : null;

  return {
    id: masterclass.id,
    slug: masterclass.slug,
    title: translation?.title ?? masterclass.title,
    subtitle: translation?.subtitle ?? masterclass.subtitle,
    description: translation?.description ?? masterclass.description,
    coverUrl: masterclass.coverUrl,
    whatYouLearn: translation?.whatYouLearn?.length
      ? translation.whatYouLearn
      : masterclass.whatYouLearn,
    materials: translation?.materials?.length
      ? translation.materials
      : masterclass.materials,
    isReleased,
    releaseAt: masterclass.releaseAt,
    hasFullAccess,
    hasMaterialFiles: masterclass.materialFiles.length > 0,
    hasSupportChat: Boolean(masterclass.supportChatUrl),
    supportChatUrl:
      hasFullAccess && isReleased ? masterclass.supportChatUrl : null,
    brief,
    lessons: masterclass.lessons.map((lesson, index) => {
      const progress = progressByLesson.get(lesson.id);
      const canWatch =
        isReleased &&
        (hasFullAccess || lesson.free) &&
        (Boolean(lesson.hlsKey && lesson.videoVersion) ||
          Boolean(lesson.legacyVideoKey));
      const lessonTranslation =
        locale === "en" ? undefined : lesson.translations[translationLocale];
      return {
        id: lesson.id,
        number: index + 1,
        title: lessonTranslation?.title ?? lesson.title,
        description: lessonTranslation?.description ?? lesson.description,
        free: lesson.free,
        durationSec: lesson.durationSec,
        videoStatus: lesson.videoStatus,
        canWatch,
        locked: !canWatch,
        positionSec: progress?.positionSec ?? 0,
        completed: Boolean(progress?.completedAt),
      };
    }),
  };
}

export type SaveProgressInput = {
  lessonId: string;
  positionSec: number;
  durationSec?: number;
  completed?: boolean;
};

/**
 * Upserts the caller's playback position. Completion is sticky so rewinding
 * for a re-watch never erases progress; watching a free masterclass lazily
 * adds it to the library so the dashboard can continue where the student
 * stopped.
 */
export async function saveProgress(userId: string, input: SaveProgressInput) {
  const access = await getLessonAccess(userId, input.lessonId);
  if (access?.masterclass.status !== "published") {
    return { status: "notFound" as const };
  }
  if (!access.canWatch) return { status: "forbidden" as const };

  await db.transaction(async (tx) => {
    let enrollment = access.enrollment;
    if (!enrollment && access.masterclass.priceCents === 0) {
      await tx
        .insert(MasterclassEnrollment)
        .values({
          userId,
          masterclassId: access.masterclass.id,
          source: "free",
        })
        .onConflictDoNothing({
          target: [
            MasterclassEnrollment.userId,
            MasterclassEnrollment.masterclassId,
          ],
        });
      const [created] = await tx
        .select()
        .from(MasterclassEnrollment)
        .where(
          and(
            eq(MasterclassEnrollment.userId, userId),
            eq(MasterclassEnrollment.masterclassId, access.masterclass.id),
          ),
        )
        .limit(1);
      enrollment = created ?? null;
    }

    const durationSec = input.durationSec ?? access.lesson.durationSec;
    const completed =
      input.completed ??
      (durationSec ? input.positionSec / durationSec >= 0.9 : false);
    const now = new Date();

    // Lock the existing row so a concurrent save waits and then reads the
    // completedAt we are about to commit — otherwise a rewound report could
    // overwrite a completion that was already fixed.
    const [existing] = await tx
      .select()
      .from(LessonProgress)
      .where(
        and(
          eq(LessonProgress.userId, userId),
          eq(LessonProgress.lessonId, input.lessonId),
        ),
      )
      .limit(1)
      .for("update");

    const positionSec = input.positionSec;
    const completedAt = existing?.completedAt ?? (completed ? now : null);

    if (existing) {
      await tx
        .update(LessonProgress)
        .set({ positionSec, completedAt, lastWatchedAt: now })
        .where(eq(LessonProgress.id, existing.id));
    } else {
      // Two first-time saves can race past the select above; the upsert
      // keeps the loser from dying on the unique index, and completion
      // stays sticky through the coalesce.
      await tx
        .insert(LessonProgress)
        .values({
          userId,
          lessonId: input.lessonId,
          positionSec,
          completedAt,
          lastWatchedAt: now,
        })
        .onConflictDoUpdate({
          target: [LessonProgress.userId, LessonProgress.lessonId],
          set: {
            positionSec,
            completedAt: sql`coalesce(${LessonProgress.completedAt}, ${completedAt})`,
            lastWatchedAt: now,
          },
        });
    }

    if (enrollment) {
      await tx
        .update(MasterclassEnrollment)
        .set({ lastViewedAt: now })
        .where(eq(MasterclassEnrollment.id, enrollment.id));
    }
  });

  return { status: "ok" as const };
}
