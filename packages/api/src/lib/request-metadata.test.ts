import { describe, expect, it } from "bun:test";

import { getClientIp, parseUserAgent } from "./request-metadata";

describe("getClientIp", () => {
  it("reads only the configured trusted proxy header", () => {
    expect(
      getClientIp(new Headers({ "cf-connecting-ip": "203.0.113.10" })),
    ).toBe("203.0.113.10");
    expect(
      getClientIp(new Headers({ "x-client-ip": "198.51.100.20" })),
    ).toBeUndefined();
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "198.51.100.20" })),
    ).toBeUndefined();
  });
});

describe("parseUserAgent", () => {
  it("detects Firefox on iOS before Safari", () => {
    const result = parseUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/120.0 Mobile/15E148 Safari/605.1.15",
    );

    expect(result).toMatchObject({
      browser: "Firefox",
      deviceType: "mobile",
      os: "iOS",
    });
  });

  it("keeps Safari on iOS as Safari", () => {
    const result = parseUserAgent(
      "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
    );

    expect(result).toMatchObject({ browser: "Safari", deviceType: "mobile" });
  });

  it("detects Android tablets without a Mobile token", () => {
    const result = parseUserAgent(
      "Mozilla/5.0 (Linux; Android 13; SM-X710) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    );

    expect(result).toMatchObject({ deviceType: "tablet", os: "Android" });
  });

  it("keeps Android phones with a Mobile token as mobile", () => {
    const result = parseUserAgent(
      "Mozilla/5.0 (Linux; Android 13; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36",
    );

    expect(result).toMatchObject({ deviceType: "mobile", os: "Android" });
  });
});
