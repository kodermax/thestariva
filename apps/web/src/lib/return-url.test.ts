import { describe, expect, it } from "bun:test";
import { safeReturnPath } from "./return-url";

describe("safeReturnPath", () => {
  it("keeps internal paths with query strings", () => {
    expect(safeReturnPath("/dashboard?start=free-class")).toBe(
      "/dashboard?start=free-class",
    );
  });

  it("falls back for missing, external, and ambiguous paths", () => {
    expect(safeReturnPath(undefined)).toBe("/dashboard");
    expect(safeReturnPath("https://example.com/dashboard")).toBe("/dashboard");
    expect(safeReturnPath("//example.com/dashboard")).toBe("/dashboard");
    expect(safeReturnPath("/\\example.com")).toBe("/dashboard");
  });
});
