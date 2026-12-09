/**
 * `Dec 9, 2026, 2:30 PM` for an instant, in the given locale. Without
 * `timeZone`, in the runtime's zone: UTC on the server, the viewer's own in
 * the browser.
 */
export function formatDateTime(
  value: Date | string,
  locale: string,
  timeZone?: string,
) {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    // A pinned zone is named, so the reader can tell it from their own clock.
    ...(timeZone ? { timeZone, timeZoneName: "short" } : {}),
  }).format(new Date(value));
}
