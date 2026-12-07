import { describe, expect, it } from "bun:test";

import { formatDuration } from "./masterclasses";

describe("formatDuration", () => {
  it("keeps the compact English format", () => {
    expect(formatDuration(5400, "en")).toBe("1h 30m");
    expect(formatDuration(960, "en")).toBe("16m");
  });

  it("localizes duration units", () => {
    expect(formatDuration(5400, "fr")).toBe("1h 30min");
    expect(formatDuration(5400, "es")).toBe("1h 30min");
  });

  it("omits zero minutes after whole hours", () => {
    expect(formatDuration(3600, "en")).toBe("1h");
    expect(formatDuration(7200, "fr")).toBe("2h");
  });
});
