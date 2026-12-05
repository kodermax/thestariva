import { describe, expect, it } from "bun:test";

import { parseAttributionCookie } from "./attribution-cookie";

describe("parseAttributionCookie", () => {
  it("parses plain and URI-encoded objects with string values", () => {
    const value = JSON.stringify({ utm_source: "yandex", yclid: "click-1" });

    expect(parseAttributionCookie(value)).toEqual({
      utm_source: "yandex",
      yclid: "click-1",
    });
    expect(parseAttributionCookie(encodeURIComponent(value))).toEqual({
      utm_source: "yandex",
      yclid: "click-1",
    });
  });

  it("rejects malformed, null, and non-string values", () => {
    expect(parseAttributionCookie("not-json")).toEqual({});
    expect(parseAttributionCookie("null")).toEqual({});
    expect(parseAttributionCookie('{"utm_source":null}')).toEqual({});
    expect(parseAttributionCookie('{"utm_source":1}')).toEqual({});
  });
});
