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

function compact<T extends Record<string, string | undefined>>(value: T) {
  return Object.fromEntries(
    Object.entries(value).filter((entry): entry is [string, string] =>
      Boolean(entry[1]),
    ),
  ) as Partial<T>;
}

export function getSessionMetadata(headers: Headers) {
  return compact({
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
  });
}
