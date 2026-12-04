import { eq, UserAttribution } from "@acme/db";
import { z } from "zod";

import { getClientIp, getGeoMetadata } from "../../lib/request-metadata";
import { protectedProcedure } from "../../orpc";

const optionalText = (max: number) => z.string().max(max).optional();
const optionalDimension = z.number().int().min(1).max(10000).optional();

/**
 * Record first-touch attribution and refresh the caller's latest technical
 * fingerprint. Campaign fields are immutable once known; last-seen fields are
 * updated on every authenticated visit.
 *
 * @example client.user.trackAttribution({ utmSource: "google", utmCampaign: "spring" })
 */
export const trackAttribution = protectedProcedure
  .input(
    z.object({
      landingPage: optionalText(2048),
      currentPage: optionalText(2048),
      referrer: optionalText(2048),
      currentReferrer: optionalText(2048),
      utmSource: optionalText(256),
      utmMedium: optionalText(256),
      utmCampaign: optionalText(512),
      utmTerm: optionalText(512),
      utmContent: optionalText(512),
      gclid: optionalText(256),
      yclid: optionalText(256),
      fbclid: optionalText(256),
      msclkid: optionalText(256),
      ttclid: optionalText(256),
      clientTimezone: optionalText(128),
      clientLocale: optionalText(64),
      screenWidth: optionalDimension,
      screenHeight: optionalDimension,
    }),
  )
  .handler(async ({ context, input }) => {
    const userId = context.session.user.id;
    const now = new Date();
    const authSession = context.session.session;
    const headerGeo = getGeoMetadata(context.headers);
    const ip = authSession.ipAddress ?? getClientIp(context.headers);
    const geo = {
      city: authSession.city ?? headerGeo.city,
      region: authSession.region ?? headerGeo.region,
      country: authSession.country ?? headerGeo.country,
    };
    const userAgent =
      authSession.userAgent ?? context.headers.get("user-agent") ?? undefined;
    const currentPage = input.currentPage ?? input.landingPage;

    const firstTouch = {
      firstIpAddress: ip,
      firstCity: geo.city,
      firstRegion: geo.region,
      firstCountry: geo.country,
      firstUserAgent: userAgent,
      firstLandingPage: input.landingPage ?? currentPage,
      firstReferrer: input.referrer,
      utmSource: input.utmSource,
      utmMedium: input.utmMedium,
      utmCampaign: input.utmCampaign,
      utmTerm: input.utmTerm,
      utmContent: input.utmContent,
      gclid: input.gclid,
      yclid: input.yclid,
      fbclid: input.fbclid,
      msclkid: input.msclkid,
      ttclid: input.ttclid,
    } as const;

    const lastTouch = {
      lastSeenAt: now,
      lastIpAddress: ip,
      lastCity: geo.city,
      lastRegion: geo.region,
      lastCountry: geo.country,
      lastUserAgent: userAgent,
      lastLandingPage: currentPage,
      lastReferrer: input.currentReferrer ?? input.referrer,
      clientTimezone: input.clientTimezone,
      clientLocale: input.clientLocale,
      screenWidth: input.screenWidth,
      screenHeight: input.screenHeight,
    } as const;

    const existing = await context.db.query.UserAttribution.findFirst({
      where: eq(UserAttribution.userId, userId),
    });

    if (!existing) {
      const [created] = await context.db
        .insert(UserAttribution)
        .values({
          userId,
          firstSeenAt: now,
          ...firstTouch,
          ...lastTouch,
        })
        .returning();
      return created;
    }

    const [updated] = await context.db
      .update(UserAttribution)
      .set({
        firstIpAddress: existing.firstIpAddress ?? firstTouch.firstIpAddress,
        firstCity: existing.firstCity ?? firstTouch.firstCity,
        firstRegion: existing.firstRegion ?? firstTouch.firstRegion,
        firstCountry: existing.firstCountry ?? firstTouch.firstCountry,
        firstUserAgent: existing.firstUserAgent ?? firstTouch.firstUserAgent,
        firstLandingPage:
          existing.firstLandingPage ?? firstTouch.firstLandingPage,
        firstReferrer: existing.firstReferrer ?? firstTouch.firstReferrer,
        utmSource: existing.utmSource ?? firstTouch.utmSource,
        utmMedium: existing.utmMedium ?? firstTouch.utmMedium,
        utmCampaign: existing.utmCampaign ?? firstTouch.utmCampaign,
        utmTerm: existing.utmTerm ?? firstTouch.utmTerm,
        utmContent: existing.utmContent ?? firstTouch.utmContent,
        gclid: existing.gclid ?? firstTouch.gclid,
        yclid: existing.yclid ?? firstTouch.yclid,
        fbclid: existing.fbclid ?? firstTouch.fbclid,
        msclkid: existing.msclkid ?? firstTouch.msclkid,
        ttclid: existing.ttclid ?? firstTouch.ttclid,
        lastIpAddress: lastTouch.lastIpAddress ?? existing.lastIpAddress,
        lastCity: lastTouch.lastCity ?? existing.lastCity,
        lastRegion: lastTouch.lastRegion ?? existing.lastRegion,
        lastCountry: lastTouch.lastCountry ?? existing.lastCountry,
        lastUserAgent: lastTouch.lastUserAgent ?? existing.lastUserAgent,
        lastLandingPage: lastTouch.lastLandingPage ?? existing.lastLandingPage,
        lastReferrer: lastTouch.lastReferrer ?? existing.lastReferrer,
        clientTimezone: lastTouch.clientTimezone ?? existing.clientTimezone,
        clientLocale: lastTouch.clientLocale ?? existing.clientLocale,
        screenWidth: lastTouch.screenWidth ?? existing.screenWidth,
        screenHeight: lastTouch.screenHeight ?? existing.screenHeight,
        lastSeenAt: now,
      })
      .where(eq(UserAttribution.userId, userId))
      .returning();

    return updated;
  });
