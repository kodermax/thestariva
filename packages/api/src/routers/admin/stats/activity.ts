import {
  ActivationCode,
  BoostySale,
  count,
  desc,
  eq,
  gte,
  Lesson,
  Masterclass,
  sql,
  UserAttribution,
  user,
} from "@thestariva/db";

import { adminProcedure } from "../../../orpc";

function utcDayKey(date: Date) {
  return date.toISOString().slice(0, 10);
}

function dailySeries(
  rows: Array<{ date: Date | null }>,
  days = 14,
): Array<{ date: string; count: number }> {
  const counts = new Map<string, number>();
  for (const row of rows) {
    if (!row.date) continue;
    const key = utcDayKey(row.date);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - (days - index - 1));
    const key = utcDayKey(date);
    return { date: key, count: counts.get(key) ?? 0 };
  });
}

/**
 * Recent operational activity for the admin home page: content changes,
 * registrations, activations, acquisition sources and Boosty sales.
 * Intentionally excludes lesson viewing analytics.
 *
 * @example client.admin.stats.activity()
 */
export const activity = adminProcedure.handler(async ({ context }) => {
  const since14Days = new Date();
  since14Days.setUTCDate(since14Days.getUTCDate() - 13);
  since14Days.setUTCHours(0, 0, 0, 0);

  const [
    recentMasterclasses,
    draftRows,
    recentUsers,
    recentActivationCodes,
    recentSales,
    registrationRows,
    redemptionRows,
    topSources,
  ] = await Promise.all([
    context.db
      .select({
        id: Masterclass.id,
        title: Masterclass.title,
        status: Masterclass.status,
        updatedAt: Masterclass.updatedAt,
        createdAt: Masterclass.createdAt,
        lessonsCount: count(Lesson.id),
      })
      .from(Masterclass)
      .leftJoin(Lesson, eq(Lesson.masterclassId, Masterclass.id))
      .groupBy(Masterclass.id)
      .orderBy(
        sql`coalesce(${Masterclass.updatedAt}, ${Masterclass.createdAt}) desc`,
      )
      .limit(6),
    context.db
      .select({
        id: Masterclass.id,
        title: Masterclass.title,
        coverUrl: Masterclass.coverUrl,
        description: Masterclass.description,
        boostyUrl: Masterclass.boostyUrl,
        priceCents: Masterclass.priceCents,
        updatedAt: Masterclass.updatedAt,
        createdAt: Masterclass.createdAt,
        lessonsCount: count(Lesson.id),
      })
      .from(Masterclass)
      .leftJoin(Lesson, eq(Lesson.masterclassId, Masterclass.id))
      .where(eq(Masterclass.status, "draft"))
      .groupBy(Masterclass.id)
      .orderBy(
        sql`coalesce(${Masterclass.updatedAt}, ${Masterclass.createdAt}) desc`,
      )
      .limit(20),
    context.db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        createdAt: user.createdAt,
      })
      .from(user)
      .orderBy(desc(user.createdAt))
      .limit(6),
    context.db
      .select({
        id: ActivationCode.id,
        email: ActivationCode.email,
        masterclassId: Masterclass.id,
        masterclassTitle: Masterclass.title,
        createdAt: ActivationCode.createdAt,
        sentAt: ActivationCode.sentAt,
        redeemedAt: ActivationCode.redeemedAt,
      })
      .from(ActivationCode)
      .innerJoin(Masterclass, eq(ActivationCode.masterclassId, Masterclass.id))
      .orderBy(desc(ActivationCode.createdAt))
      .limit(6),
    context.db
      .select({
        id: BoostySale.id,
        buyerEmail: BoostySale.buyerEmail,
        buyerName: BoostySale.buyerName,
        amountRub: BoostySale.amountRub,
        soldAt: BoostySale.soldAt,
        masterclassId: Masterclass.id,
        masterclassTitle: Masterclass.title,
      })
      .from(BoostySale)
      .leftJoin(ActivationCode, eq(ActivationCode.boostySaleId, BoostySale.id))
      .leftJoin(Masterclass, eq(ActivationCode.masterclassId, Masterclass.id))
      .orderBy(desc(BoostySale.soldAt))
      .limit(6),
    context.db
      .select({ date: user.createdAt })
      .from(user)
      .where(gte(user.createdAt, since14Days)),
    context.db
      .select({ date: ActivationCode.redeemedAt })
      .from(ActivationCode)
      .where(gte(ActivationCode.redeemedAt, since14Days)),
    context.db
      .select({
        source: sql<string>`coalesce(nullif(${UserAttribution.utmSource}, ''), 'direct')`,
        total: sql<number>`count(*)::int`,
      })
      .from(UserAttribution)
      .groupBy(
        sql`coalesce(nullif(${UserAttribution.utmSource}, ''), 'direct')`,
      )
      .orderBy(sql`count(*) desc`)
      .limit(5),
  ]);

  const incompleteDrafts = draftRows
    .map((row) => {
      const missing = [
        row.coverUrl ? null : "обложка",
        row.description.trim() ? null : "описание",
        row.lessonsCount > 0 ? null : "уроки",
        row.priceCents > 0 && !row.boostyUrl ? "ссылка Boosty" : null,
      ].filter((item): item is string => Boolean(item));

      return {
        id: row.id,
        title: row.title,
        updatedAt: row.updatedAt,
        createdAt: row.createdAt,
        missing,
      };
    })
    .filter((row) => row.missing.length > 0)
    .slice(0, 5);

  return {
    content: {
      recentMasterclasses,
      incompleteDrafts,
    },
    users: {
      recent: recentUsers,
      registrationsDaily: dailySeries(registrationRows),
    },
    access: {
      recentActivationCodes,
      redemptionsDaily: dailySeries(redemptionRows),
      topSources,
    },
    sales: {
      recent: recentSales,
    },
  };
});
