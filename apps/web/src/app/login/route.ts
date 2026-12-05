import type { NextRequest } from "next/server";
import { connection } from "next/server";
import {
  ATTRIBUTION_COOKIE,
  parseAttributionCookie,
} from "~/lib/attribution-cookie";

const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "gclid",
  "yclid",
  "fbclid",
  "msclkid",
  "ttclid",
  "landing_page",
  "referrer",
] as const;

function readCookieAttribution(request: NextRequest) {
  return parseAttributionCookie(request.cookies.get(ATTRIBUTION_COOKIE)?.value);
}

/**
 * `/login` is the short, stable entry point shared by emails, ads and the
 * site header. Authentication now lives on this site, so the route hands off
 * to the localized `/auth/login` page — preserving campaign parameters on the
 * way, which lets the i18n middleware fold them into the attribution cookie.
 */
export async function GET(request: NextRequest) {
  await connection();
  const source = new URL(request.url);
  const target = new URL("/auth/login", request.url);
  const stored = readCookieAttribution(request);

  for (const key of ATTRIBUTION_KEYS) {
    const value = source.searchParams.get(key) ?? stored[key];
    if (value) target.searchParams.set(key, value);
  }

  return Response.redirect(target, 307);
}
