import { env } from "@thestariva/config";
import {
  ActivationCode,
  BoostySale,
  Lesson,
  LessonAudioTrack,
  LessonSubtitleTrack,
  Masterclass,
  MasterclassEnrollment,
  sql,
  user,
} from "@thestariva/db";

import { adminProcedure } from "../../../orpc";

/**
 * Operational overview for the admin home page: audience, catalog, media
 * pipeline, access codes and Boosty sales. Uses aggregate queries only.
 *
 * @example client.admin.stats.overview()
 */
export const overview = adminProcedure.handler(async ({ context }) => {
  const [
    userRows,
    masterclassRows,
    lessonRows,
    audioRows,
    subtitleRows,
    enrollmentRows,
    activationRows,
    boostyRows,
  ] = await Promise.all([
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        newLast7Days: sql<number>`(count(*) filter (where ${user.createdAt} >= now() - interval '7 days'))::int`,
        newLast30Days: sql<number>`(count(*) filter (where ${user.createdAt} >= now() - interval '30 days'))::int`,
      })
      .from(user),
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        published: sql<number>`(count(*) filter (where ${Masterclass.status} = 'published'))::int`,
        drafts: sql<number>`(count(*) filter (where ${Masterclass.status} = 'draft'))::int`,
        featured: sql<number>`(count(*) filter (where ${Masterclass.featured}))::int`,
        free: sql<number>`(count(*) filter (where ${Masterclass.priceCents} = 0))::int`,
        paid: sql<number>`(count(*) filter (where ${Masterclass.priceCents} > 0))::int`,
      })
      .from(Masterclass),
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        ready: sql<number>`(count(*) filter (where ${Lesson.videoStatus} = 'ready'))::int`,
        processing: sql<number>`(count(*) filter (where ${Lesson.videoStatus} = 'processing'))::int`,
        uploading: sql<number>`(count(*) filter (where ${Lesson.videoStatus} = 'uploading'))::int`,
        failed: sql<number>`(count(*) filter (where ${Lesson.videoStatus} = 'failed'))::int`,
        withoutVideo: sql<number>`(count(*) filter (where ${Lesson.videoStatus} = 'none'))::int`,
      })
      .from(Lesson),
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        ready: sql<number>`(count(*) filter (where ${LessonAudioTrack.status} = 'ready'))::int`,
        processing: sql<number>`(count(*) filter (where ${LessonAudioTrack.status} = 'processing'))::int`,
        uploading: sql<number>`(count(*) filter (where ${LessonAudioTrack.status} = 'uploading'))::int`,
        failed: sql<number>`(count(*) filter (where ${LessonAudioTrack.status} = 'failed'))::int`,
      })
      .from(LessonAudioTrack),
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        ready: sql<number>`(count(*) filter (where ${LessonSubtitleTrack.status} = 'ready'))::int`,
        processing: sql<number>`(count(*) filter (where ${LessonSubtitleTrack.status} = 'processing'))::int`,
        uploading: sql<number>`(count(*) filter (where ${LessonSubtitleTrack.status} = 'uploading'))::int`,
        failed: sql<number>`(count(*) filter (where ${LessonSubtitleTrack.status} = 'failed'))::int`,
      })
      .from(LessonSubtitleTrack),
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        free: sql<number>`(count(*) filter (where ${MasterclassEnrollment.source} = 'free'))::int`,
        activation: sql<number>`(count(*) filter (where ${MasterclassEnrollment.source} = 'activation'))::int`,
        admin: sql<number>`(count(*) filter (where ${MasterclassEnrollment.source} = 'admin'))::int`,
        last30Days: sql<number>`(count(*) filter (where ${MasterclassEnrollment.createdAt} >= now() - interval '30 days'))::int`,
      })
      .from(MasterclassEnrollment),
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        sent: sql<number>`(count(*) filter (where ${ActivationCode.sentAt} is not null))::int`,
        unsent: sql<number>`(count(*) filter (where ${ActivationCode.sentAt} is null))::int`,
        redeemed: sql<number>`(count(*) filter (where ${ActivationCode.redeemedAt} is not null))::int`,
        redeemedLast30Days: sql<number>`(count(*) filter (where ${ActivationCode.redeemedAt} >= now() - interval '30 days'))::int`,
      })
      .from(ActivationCode),
    context.db
      .select({
        total: sql<number>`count(*)::int`,
        last30Days: sql<number>`(count(*) filter (where ${BoostySale.soldAt} >= now() - interval '30 days'))::int`,
        revenueRubLast30Days: sql<number>`coalesce((sum(${BoostySale.amountRub}) filter (where ${BoostySale.soldAt} >= now() - interval '30 days'))::float8, 0)`,
      })
      .from(BoostySale),
  ]);

  return {
    mediaPipeline: {
      mode:
        env.VIDEO_TRANSCODE_MODE === "local"
          ? "local"
          : env.TRIGGER_SECRET_KEY
            ? "trigger"
            : "inline",
      triggerConfigured: Boolean(env.TRIGGER_SECRET_KEY),
    },
    users: {
      total: userRows[0]?.total ?? 0,
      newLast7Days: userRows[0]?.newLast7Days ?? 0,
      newLast30Days: userRows[0]?.newLast30Days ?? 0,
    },
    masterclasses: {
      total: masterclassRows[0]?.total ?? 0,
      published: masterclassRows[0]?.published ?? 0,
      drafts: masterclassRows[0]?.drafts ?? 0,
      featured: masterclassRows[0]?.featured ?? 0,
      free: masterclassRows[0]?.free ?? 0,
      paid: masterclassRows[0]?.paid ?? 0,
    },
    lessons: {
      total: lessonRows[0]?.total ?? 0,
      ready: lessonRows[0]?.ready ?? 0,
      processing: lessonRows[0]?.processing ?? 0,
      uploading: lessonRows[0]?.uploading ?? 0,
      failed: lessonRows[0]?.failed ?? 0,
      withoutVideo: lessonRows[0]?.withoutVideo ?? 0,
    },
    media: {
      audioTracks: {
        total: audioRows[0]?.total ?? 0,
        ready: audioRows[0]?.ready ?? 0,
        processing: audioRows[0]?.processing ?? 0,
        uploading: audioRows[0]?.uploading ?? 0,
        failed: audioRows[0]?.failed ?? 0,
      },
      subtitleTracks: {
        total: subtitleRows[0]?.total ?? 0,
        ready: subtitleRows[0]?.ready ?? 0,
        processing: subtitleRows[0]?.processing ?? 0,
        uploading: subtitleRows[0]?.uploading ?? 0,
        failed: subtitleRows[0]?.failed ?? 0,
      },
    },
    enrollments: {
      total: enrollmentRows[0]?.total ?? 0,
      free: enrollmentRows[0]?.free ?? 0,
      activation: enrollmentRows[0]?.activation ?? 0,
      admin: enrollmentRows[0]?.admin ?? 0,
      last30Days: enrollmentRows[0]?.last30Days ?? 0,
    },
    activationCodes: {
      total: activationRows[0]?.total ?? 0,
      sent: activationRows[0]?.sent ?? 0,
      unsent: activationRows[0]?.unsent ?? 0,
      redeemed: activationRows[0]?.redeemed ?? 0,
      redeemedLast30Days: activationRows[0]?.redeemedLast30Days ?? 0,
    },
    boostySales: {
      total: boostyRows[0]?.total ?? 0,
      last30Days: boostyRows[0]?.last30Days ?? 0,
      revenueRubLast30Days: boostyRows[0]?.revenueRubLast30Days ?? 0,
    },
  };
});
