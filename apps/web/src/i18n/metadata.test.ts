import { describe, expect, it } from "bun:test";

import { languageAlternates, localizedPath } from "./metadata";

describe("localizedPath", () => {
  it("keeps the default English locale unprefixed", () => {
    expect(localizedPath("en")).toBe("/");
    expect(localizedPath("en", "/privacy")).toBe("/privacy");
  });

  it("prefixes non-default locales", () => {
    expect(localizedPath("fr")).toBe("/fr");
    expect(localizedPath("fr", "/privacy")).toBe("/fr/privacy");
    expect(localizedPath("es", "/terms")).toBe("/es/terms");
    expect(localizedPath("ru", "/privacy")).toBe("/ru/privacy");
    expect(localizedPath("de", "/terms")).toBe("/de/terms");
  });
});

describe("languageAlternates", () => {
  it("points x-default at the unprefixed English URL", () => {
    expect(languageAlternates("/terms")).toEqual({
      en: "/terms",
      fr: "/fr/terms",
      es: "/es/terms",
      ru: "/ru/terms",
      de: "/de/terms",
      "x-default": "/terms",
    });
  });
});
