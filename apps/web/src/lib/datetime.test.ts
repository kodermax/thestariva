import { describe, expect, it } from "bun:test";
import { formatDateTime } from "./datetime";

const INSTANT = "2026-12-09T14:30:00Z";

describe("formatDateTime", () => {
  it("names a pinned zone", () => {
    expect(formatDateTime(INSTANT, "en", "UTC")).toBe(
      "Dec 9, 2026, 2:30 PM UTC",
    );
  });

  it("moves the clock with the zone", () => {
    expect(formatDateTime(INSTANT, "en", "Europe/Moscow")).toMatch(
      /Dec 9, 2026, 5:30 PM/,
    );
    expect(formatDateTime(INSTANT, "en", "America/Los_Angeles")).toMatch(
      /Dec 9, 2026, 6:30 AM/,
    );
  });
});
