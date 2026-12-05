import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { env } from "~/env";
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

export async function GET(request: NextRequest) {
  await connection();
  const source = new URL(request.url);
  const target = new URL("/auth/login", env.APP_URL);
  const stored = readCookieAttribution(request);

  for (const key of ATTRIBUTION_KEYS) {
    const value = source.searchParams.get(key) ?? stored[key];
    if (value) target.searchParams.set(key, value);
  }

  return Response.redirect(target, 307);
}
