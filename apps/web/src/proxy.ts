import { type NextRequest, NextResponse } from "next/server";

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
] as const;

function externalReferrer(request: NextRequest) {
  const referrer = request.headers.get("referer");
  if (!referrer) return;
  try {
    const url = new URL(referrer);
    return url.host !== request.nextUrl.host ? referrer : undefined;
  } catch {
    return undefined;
  }
}

function readStoredAttribution(request: NextRequest) {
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

export function proxy(request: NextRequest) {
  const response = NextResponse.next();
  const stored = readStoredAttribution(request);
  const explicit: Record<string, string> = {};
  let hasExplicitCampaign = false;

  for (const key of ATTRIBUTION_KEYS) {
    const value = request.nextUrl.searchParams.get(key);
    if (value) {
      explicit[key] = value;
      hasExplicitCampaign = true;
    }
  }

  const storedHasCampaign = ATTRIBUTION_KEYS.some((key) => stored[key]);
  const hasCookie = request.cookies.has(ATTRIBUTION_COOKIE);
  if (hasCookie && (storedHasCampaign || !hasExplicitCampaign)) {
    return response;
  }

  const referrer = externalReferrer(request);
  const attribution: Record<string, string> = {
    ...stored,
    ...explicit,
    landing_page: stored.landing_page ?? request.url,
  };
  if (stored.referrer ?? referrer) {
    attribution.referrer = stored.referrer ?? referrer ?? "";
  }

  response.cookies.set(ATTRIBUTION_COOKIE, JSON.stringify(attribution), {
    httpOnly: true,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    maxAge: 60 * 60 * 24 * 180,
    path: "/",
  });
  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next|_vercel|icon|apple-icon|.*opengraph-image|.*\\..*).*)",
  ],
};
