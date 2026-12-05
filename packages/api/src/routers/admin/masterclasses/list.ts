import { count, eq, Lesson, Masterclass, sql } from "@thestariva/db";

import { adminProcedure } from "../../../orpc";

/**
 * List all masterclasses with their lesson counts, newest first.
 *
 * @example client.admin.masterclasses.list()
 */
export const list = adminProcedure.handler(async ({ context }) => {
  return context.db
    .select({
      id: Masterclass.id,
      slug: Masterclass.slug,
      title: Masterclass.title,
      description: Masterclass.description,
      coverKey: Masterclass.coverKey,
      status: Masterclass.status,
      category: Masterclass.category,
      level: Masterclass.level,
      priceCents: Masterclass.priceCents,
      currency: Masterclass.currency,
      featured: Masterclass.featured,
      createdAt: Masterclass.createdAt,
      updatedAt: Masterclass.updatedAt,
      lessonsCount: count(Lesson.id),
    })
    .from(Masterclass)
    .leftJoin(Lesson, eq(Lesson.masterclassId, Masterclass.id))
    .groupBy(Masterclass.id)
    .orderBy(sql`${Masterclass.createdAt} desc`);
});
