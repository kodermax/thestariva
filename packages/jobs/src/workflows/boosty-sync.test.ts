import { describe, expect, test } from "bun:test";

import { boostyPostIdFromUrl, generateActivationCode } from "./boosty-sync";

describe("boostyPostIdFromUrl", () => {
  test("extracts the post uuid from a boosty post url", () => {
    expect(
      boostyPostIdFromUrl(
        "https://boosty.to/stariva/posts/9a350ead-0637-4300-9b0e-4ee5d39a5470",
      ),
    ).toBe("9a350ead-0637-4300-9b0e-4ee5d39a5470");
  });

  test("lowercases uppercase uuids", () => {
    expect(
      boostyPostIdFromUrl(
        "https://boosty.to/stariva/posts/9A350EAD-0637-4300-9B0E-4EE5D39A5470",
      ),
    ).toBe("9a350ead-0637-4300-9b0e-4ee5d39a5470");
  });

  test("returns null for non-post urls and empty input", () => {
    expect(boostyPostIdFromUrl("https://boosty.to/stariva")).toBeNull();
    expect(boostyPostIdFromUrl(null)).toBeNull();
    expect(boostyPostIdFromUrl(undefined)).toBeNull();
    expect(boostyPostIdFromUrl("")).toBeNull();
  });
});

describe("generateActivationCode", () => {
  test("has the XXXX-XXXX shape", () => {
    expect(generateActivationCode()).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  });

  test("never contains ambiguous characters", () => {
    for (let index = 0; index < 100; index += 1) {
      expect(generateActivationCode()).not.toMatch(/[01OIL]/);
    }
  });

  test("produces varying codes", () => {
    const codes = new Set(
      Array.from({ length: 20 }, () => generateActivationCode()),
    );
    expect(codes.size).toBeGreaterThan(15);
  });
});
