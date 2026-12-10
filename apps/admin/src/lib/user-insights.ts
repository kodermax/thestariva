type AttributionLike = {
  utmSource?: string | null;
  firstReferrer?: string | null;
} | null;

export function hostnameOf(value: string | null | undefined) {
  if (!value) return undefined;
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return undefined;
  }
}

export function sourceLabel(attribution: AttributionLike) {
  if (!attribution) return "—";
  if (attribution.utmSource) return attribution.utmSource;
  const host = hostnameOf(attribution?.firstReferrer);
  return host ?? "Прямой заход";
}

export function locationLabel(parts: {
  city?: string | null;
  region?: string | null;
  country?: string | null;
}) {
  const values = [parts.city, parts.region, parts.country].filter(
    (value, index, array): value is string =>
      Boolean(value) && array.indexOf(value) === index,
  );
  return values.length ? values.join(" · ") : "—";
}

export function valueOrDash(value: string | number | null | undefined) {
  return value === null || value === undefined || value === "" ? "—" : value;
}

export function formatDateTime(value: Date | string | null | undefined) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export function safeHttpUrl(value: string | null | undefined) {
  if (!value) return undefined;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:"
      ? value
      : undefined;
  } catch {
    return undefined;
  }
}
