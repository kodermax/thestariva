import {
  desc,
  inArray,
  session,
  sql,
  UserAttribution,
  user,
} from "@thestariva/db";
import { z } from "zod";

import { parseUserAgent } from "../../../lib/request-metadata";
import { adminProcedure } from "../../../orpc";

/**
 * List registered users with acquisition and latest-session metadata.
 *
 * @example client.admin.users.list({ limit: 20, offset: 0, query: "anna" })
 */
export const list = adminProcedure
  .input(
    z.object({
      limit: z.number().min(1).max(100).default(20),
      offset: z.number().min(0).default(0),
      query: z.string().trim().max(200).optional(),
    }),
  )
  .handler(async ({ context, input }) => {
    const query = input.query?.trim();
    const pattern = query ? `%${query.toLowerCase()}%` : undefined;
    const where = pattern
      ? sql`lower(${user.name}) like ${pattern} or lower(${user.email}) like ${pattern}`
      : undefined;

    const users = await context.db
      .select({
        id: user.id,
        name: user.name,
        email: user.email,
        username: user.username,
        image: user.image,
        emailVerified: user.emailVerified,
        language: user.language,
        role: user.role,
        banned: user.banned,
        banReason: user.banReason,
        banExpires: user.banExpires,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })
      .from(user)
      .where(where)
      .orderBy(desc(user.createdAt))
      .limit(input.limit)
      .offset(input.offset);

    const [countRow] = await context.db
      .select({ count: sql<number>`count(*)::int` })
      .from(user)
      .where(where);

    const userIds = users.map((row) => row.id);
    const attributions = userIds.length
      ? await context.db
          .select()
          .from(UserAttribution)
          .where(inArray(UserAttribution.userId, userIds))
      : [];
    const sessions = userIds.length
      ? await context.db
          .selectDistinctOn([session.userId], {
            id: session.id,
            userId: session.userId,
            createdAt: session.createdAt,
            expiresAt: session.expiresAt,
            ipAddress: session.ipAddress,
            userAgent: session.userAgent,
            city: session.city,
            region: session.region,
            country: session.country,
            timezone: session.timezone,
            locale: session.locale,
          })
          .from(session)
          .where(inArray(session.userId, userIds))
          .orderBy(session.userId, desc(session.createdAt))
      : [];

    const attributionByUser = new Map(
      attributions.map((row) => [row.userId, row]),
    );
    const latestSessionByUser = new Map<string, (typeof sessions)[number]>();
    for (const row of sessions) {
      if (!latestSessionByUser.has(row.userId)) {
        latestSessionByUser.set(row.userId, row);
      }
    }

    return {
      items: users.map((row) => ({
        ...row,
        attribution: attributionByUser.get(row.id) ?? null,
        latestSession: (() => {
          const latest = latestSessionByUser.get(row.id);
          return latest
            ? { ...latest, ...parseUserAgent(latest.userAgent) }
            : null;
        })(),
      })),
      total: countRow?.count ?? 0,
      limit: input.limit,
      offset: input.offset,
    };
  });
