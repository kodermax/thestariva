import type { NextRequest } from "next/server";
import { connection } from "next/server";
import { env } from "~/env";

const ATTRIBUTION_COOKIE = "thestariva_attribution";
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
  try {
    const raw = request.cookies.get(ATTRIBUTION_COOKIE)?.value;
    if (!raw) return {};
    try {
      return JSON.parse(raw) as Record<string, string>;
    } catch {
      return JSON.parse(decodeURIComponent(raw)) as Record<string, string>;
    }
  } catch {
    return {};
  }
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
