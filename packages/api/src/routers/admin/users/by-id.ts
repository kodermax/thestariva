import {
  account,
  desc,
  eq,
  session,
  sql,
  UserAttribution,
  UserAuthEvent,
  user,
} from "@thestariva/db";
import { z } from "zod";

import { parseUserAgent } from "../../../lib/request-metadata";
import { adminProcedure } from "../../../orpc";

/**
 * Get everything an admin needs for a user: profile, first/last-touch
 * attribution, recent sessions without tokens, and OAuth account metadata.
 */
export const byId = adminProcedure
  .errors({ NOT_FOUND: { message: "Пользователь не найден" } })
  .input(z.object({ id: z.string().min(1) }))
  .handler(async ({ context, input, errors }) => {
    const found = await context.db.query.user.findFirst({
      where: eq(user.id, input.id),
    });

    if (!found) {
      throw errors.NOT_FOUND();
    }

    const attribution = await context.db.query.UserAttribution.findFirst({
      where: eq(UserAttribution.userId, input.id),
    });

    const sessions = await context.db
      .select({
        id: session.id,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        expiresAt: session.expiresAt,
        ipAddress: session.ipAddress,
        userAgent: session.userAgent,
        city: session.city,
        region: session.region,
        country: session.country,
        timezone: session.timezone,
        latitude: session.latitude,
        longitude: session.longitude,
        locale: session.locale,
        impersonatedBy: session.impersonatedBy,
      })
      .from(session)
      .where(eq(session.userId, input.id))
      .orderBy(desc(session.createdAt))
      .limit(20);

    const authEvents = await context.db
      .select({
        id: UserAuthEvent.id,
        sessionId: UserAuthEvent.sessionId,
        method: UserAuthEvent.method,
        createdAt: UserAuthEvent.createdAt,
        ipAddress: UserAuthEvent.ipAddress,
        userAgent: UserAuthEvent.userAgent,
        city: UserAuthEvent.city,
        region: UserAuthEvent.region,
        country: UserAuthEvent.country,
        timezone: UserAuthEvent.timezone,
        latitude: UserAuthEvent.latitude,
        longitude: UserAuthEvent.longitude,
        locale: UserAuthEvent.locale,
        impersonatedBy: UserAuthEvent.impersonatedBy,
      })
      .from(UserAuthEvent)
      .where(eq(UserAuthEvent.userId, input.id))
      .orderBy(desc(UserAuthEvent.createdAt))
      .limit(50);

    const accounts = await context.db
      .select({
        id: account.id,
        accountId: account.accountId,
        providerId: account.providerId,
        scope: account.scope,
        createdAt: account.createdAt,
        updatedAt: account.updatedAt,
      })
      .from(account)
      .where(eq(account.userId, input.id));

    const [sessionCount] = await context.db
      .select({ count: sql<number>`count(*)::int` })
      .from(session)
      .where(eq(session.userId, input.id));

    return {
      user: found,
      attribution: attribution ?? null,
      attributionDevice: parseUserAgent(
        attribution?.lastUserAgent ?? attribution?.firstUserAgent,
      ),
      sessions: sessions.map((row) => ({
        ...row,
        ...parseUserAgent(row.userAgent),
      })),
      authEvents: authEvents.map((row) => ({
        ...row,
        ...parseUserAgent(row.userAgent),
      })),
      accounts,
      stats: {
        sessions: sessionCount?.count ?? 0,
        accounts: accounts.length,
      },
    };
  });
