import { env } from "@thestariva/config";

function firstHeader(headers: Headers, names: string[]) {
  for (const name of names) {
    const value = headers.get(name);
    if (value) return value;
  }
}

function decodeHeaderValue(value: string | undefined) {
  if (!value) return undefined;
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function firstForwardedIp(value: string | undefined) {
  return value?.split(",")[0]?.trim() || undefined;
}

export function getClientIp(headers: Headers) {
  const trustedHeader = env.TRUSTED_PROXY_CLIENT_IP_HEADER;
  if (trustedHeader) {
    return firstForwardedIp(headers.get(trustedHeader) ?? undefined);
  }

  if (!env.VERCEL_ENV) return undefined;
  return firstForwardedIp(headers.get("x-forwarded-for") ?? undefined);
}

export function getGeoMetadata(headers: Headers) {
  return {
    city: decodeHeaderValue(
      firstHeader(headers, ["x-vercel-ip-city", "x-geo-city", "cf-ipcity"]),
    ),
    region: decodeHeaderValue(
      firstHeader(headers, [
        "x-vercel-ip-country-region",
        "x-geo-region",
        "cf-region",
      ]),
    ),
    country: firstHeader(headers, [
      "x-vercel-ip-country",
      "x-geo-country",
      "cf-ipcountry",
    ]),
    timezone: decodeHeaderValue(
      firstHeader(headers, ["x-vercel-ip-timezone", "x-geo-timezone"]),
    ),
    latitude: firstHeader(headers, ["x-vercel-ip-latitude", "x-geo-latitude"]),
    longitude: firstHeader(headers, [
      "x-vercel-ip-longitude",
      "x-geo-longitude",
    ]),
    locale: headers.get("accept-language")?.split(",")[0]?.trim(),
  };
}

export function parseUserAgent(userAgent: string | null | undefined) {
  const ua = userAgent?.toLowerCase() ?? "";

  const deviceType = !userAgent
    ? undefined
    : ua.includes("ipad") || ua.includes("tablet")
      ? "tablet"
      : ua.includes("android") && !ua.includes("mobile")
        ? "tablet"
        : ua.includes("mobile") ||
            ua.includes("iphone") ||
            ua.includes("android")
          ? "mobile"
          : "desktop";

  const browser = ua.includes("edg/")
    ? "Edge"
    : ua.includes("yabrowser")
      ? "Yandex Browser"
      : ua.includes("opr/") || ua.includes("opera")
        ? "Opera"
        : ua.includes("firefox") || ua.includes("fxios/")
          ? "Firefox"
          : ua.includes("chrome") || ua.includes("crios")
            ? "Chrome"
            : ua.includes("safari")
              ? "Safari"
              : undefined;

  const os = ua.includes("windows")
    ? "Windows"
    : ua.includes("android")
      ? "Android"
      : ua.includes("iphone") || ua.includes("ipad") || ua.includes("ios")
        ? "iOS"
        : ua.includes("mac os") || ua.includes("macintosh")
          ? "macOS"
          : ua.includes("linux")
            ? "Linux"
            : undefined;

  return { deviceType, browser, os };
}
