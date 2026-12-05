import { z } from "zod";

export const ATTRIBUTION_COOKIE = "thestariva_attribution";

const attributionCookieSchema = z.record(z.string(), z.string());

function parseAttributionJson(raw: string) {
  const parsed = attributionCookieSchema.safeParse(JSON.parse(raw));
  return parsed.success ? parsed.data : null;
}

export function parseAttributionCookie(raw: string | undefined) {
  if (!raw) return {};

  try {
    return parseAttributionJson(raw) ?? {};
  } catch {
    try {
      return parseAttributionJson(decodeURIComponent(raw)) ?? {};
    } catch {
      return {};
    }
  }
}
