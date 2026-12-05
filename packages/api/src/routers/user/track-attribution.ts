import {
  CreateUserAttributionSchema,
  sql,
  UserAttribution,
} from "@thestariva/db";
import { z } from "zod";

import { getClientIp, getGeoMetadata } from "../../lib/request-metadata";
import { protectedProcedure } from "../../orpc";

const optionalText = (max: number) => z.string().max(max).optional();
const present = <T>(value: T | null | undefined) => value ?? undefined;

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
      ...CreateUserAttributionSchema.shape,
    }),
  )
  .handler(async ({ context, input }) => {
    const userId = context.session.user.id;
    const now = new Date();
    const authSession = context.session.session;
    const headerGeo = getGeoMetadata(context.headers);
    const requestIp = getClientIp(context.headers);
    const requestUserAgent = context.headers.get("user-agent") ?? undefined;

    const firstIp = authSession.ipAddress ?? requestIp;
    const firstGeo = {
      city: authSession.city ?? headerGeo.city,
      region: authSession.region ?? headerGeo.region,
      country: authSession.country ?? headerGeo.country,
    };
    const firstUserAgent = authSession.userAgent ?? requestUserAgent;
    const lastGeo = {
      city: headerGeo.city ?? authSession.city,
      region: headerGeo.region ?? authSession.region,
      country: headerGeo.country ?? authSession.country,
    };
    const lastUserAgent = requestUserAgent ?? authSession.userAgent;
    const currentPage = input.currentPage ?? input.landingPage;

    const firstTouch = {
      firstIpAddress: firstIp,
      firstCity: firstGeo.city,
      firstRegion: firstGeo.region,
      firstCountry: firstGeo.country,
      firstUserAgent,
      firstLandingPage: input.landingPage ?? currentPage,
      firstReferrer: input.referrer,
      utmSource: present(input.utmSource),
      utmMedium: present(input.utmMedium),
      utmCampaign: present(input.utmCampaign),
      utmTerm: present(input.utmTerm),
      utmContent: present(input.utmContent),
      gclid: present(input.gclid),
      yclid: present(input.yclid),
      fbclid: present(input.fbclid),
      msclkid: present(input.msclkid),
      ttclid: present(input.ttclid),
    } as const;

    const lastTouch = {
      lastSeenAt: now,
      lastIpAddress: requestIp ?? authSession.ipAddress,
      lastCity: lastGeo.city,
      lastRegion: lastGeo.region,
      lastCountry: lastGeo.country,
      lastUserAgent,
      lastLandingPage: currentPage,
      lastReferrer: input.currentReferrer ?? input.referrer,
      clientTimezone: present(input.clientTimezone),
      clientLocale: present(input.clientLocale),
      screenWidth: present(input.screenWidth),
      screenHeight: present(input.screenHeight),
    } as const;

    const [row] = await context.db
      .insert(UserAttribution)
      .values({
        userId,
        firstSeenAt: now,
        ...firstTouch,
        ...lastTouch,
      })
      .onConflictDoUpdate({
        target: UserAttribution.userId,
        set: {
          firstIpAddress: sql`coalesce(${UserAttribution.firstIpAddress}, ${firstTouch.firstIpAddress ?? null})`,
          firstCity: sql`coalesce(${UserAttribution.firstCity}, ${firstTouch.firstCity ?? null})`,
          firstRegion: sql`coalesce(${UserAttribution.firstRegion}, ${firstTouch.firstRegion ?? null})`,
          firstCountry: sql`coalesce(${UserAttribution.firstCountry}, ${firstTouch.firstCountry ?? null})`,
          firstUserAgent: sql`coalesce(${UserAttribution.firstUserAgent}, ${firstTouch.firstUserAgent ?? null})`,
          firstLandingPage: sql`coalesce(${UserAttribution.firstLandingPage}, ${firstTouch.firstLandingPage ?? null})`,
          firstReferrer: sql`coalesce(${UserAttribution.firstReferrer}, ${firstTouch.firstReferrer ?? null})`,
          utmSource: sql`coalesce(${UserAttribution.utmSource}, ${firstTouch.utmSource ?? null})`,
          utmMedium: sql`coalesce(${UserAttribution.utmMedium}, ${firstTouch.utmMedium ?? null})`,
          utmCampaign: sql`coalesce(${UserAttribution.utmCampaign}, ${firstTouch.utmCampaign ?? null})`,
          utmTerm: sql`coalesce(${UserAttribution.utmTerm}, ${firstTouch.utmTerm ?? null})`,
          utmContent: sql`coalesce(${UserAttribution.utmContent}, ${firstTouch.utmContent ?? null})`,
          gclid: sql`coalesce(${UserAttribution.gclid}, ${firstTouch.gclid ?? null})`,
          yclid: sql`coalesce(${UserAttribution.yclid}, ${firstTouch.yclid ?? null})`,
          fbclid: sql`coalesce(${UserAttribution.fbclid}, ${firstTouch.fbclid ?? null})`,
          msclkid: sql`coalesce(${UserAttribution.msclkid}, ${firstTouch.msclkid ?? null})`,
          ttclid: sql`coalesce(${UserAttribution.ttclid}, ${firstTouch.ttclid ?? null})`,
          lastIpAddress: sql`coalesce(${lastTouch.lastIpAddress ?? null}, ${UserAttribution.lastIpAddress})`,
          lastCity: sql`coalesce(${lastTouch.lastCity ?? null}, ${UserAttribution.lastCity})`,
          lastRegion: sql`coalesce(${lastTouch.lastRegion ?? null}, ${UserAttribution.lastRegion})`,
          lastCountry: sql`coalesce(${lastTouch.lastCountry ?? null}, ${UserAttribution.lastCountry})`,
          lastUserAgent: sql`coalesce(${lastTouch.lastUserAgent ?? null}, ${UserAttribution.lastUserAgent})`,
          lastLandingPage: sql`coalesce(${lastTouch.lastLandingPage ?? null}, ${UserAttribution.lastLandingPage})`,
          lastReferrer: sql`coalesce(${lastTouch.lastReferrer ?? null}, ${UserAttribution.lastReferrer})`,
          clientTimezone: sql`coalesce(${lastTouch.clientTimezone ?? null}, ${UserAttribution.clientTimezone})`,
          clientLocale: sql`coalesce(${lastTouch.clientLocale ?? null}, ${UserAttribution.clientLocale})`,
          screenWidth: sql`coalesce(${lastTouch.screenWidth ?? null}, ${UserAttribution.screenWidth})`,
          screenHeight: sql`coalesce(${lastTouch.screenHeight ?? null}, ${UserAttribution.screenHeight})`,
          lastSeenAt: now,
        },
      })
      .returning();

    return row;
  });
