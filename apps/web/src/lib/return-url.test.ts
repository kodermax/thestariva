import { describe, expect, it } from "bun:test";
import { safeReturnPath, withRedeemFragment } from "./return-url";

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

  it("falls back for control characters and encoded separators in the path", () => {
    expect(safeReturnPath("/\t/example.com")).toBe("/dashboard");
    expect(safeReturnPath("/\n/example.com")).toBe("/dashboard");
    expect(safeReturnPath("/%2fexample.com")).toBe("/dashboard");
    expect(safeReturnPath("/dashboard%5c@example.com")).toBe("/dashboard");
  });

  it("keeps encoded separators inside the query string", () => {
    expect(safeReturnPath("/dashboard?start=a%2Fb")).toBe(
      "/dashboard?start=a%2Fb",
    );
  });
});

describe("withRedeemFragment", () => {
  it("restores the redeem anchor carried through sign-in", () => {
    expect(withRedeemFragment("/dashboard?redeem=1")).toBe(
      "/dashboard?redeem=1#redeem",
    );
    expect(withRedeemFragment("/dashboard?start=x&redeem=1")).toBe(
      "/dashboard?start=x&redeem=1#redeem",
    );
  });

  it("leaves other and already anchored paths unchanged", () => {
    expect(withRedeemFragment("/dashboard")).toBe("/dashboard");
    expect(withRedeemFragment("/dashboard?redeem=0")).toBe(
      "/dashboard?redeem=0",
    );
    expect(withRedeemFragment("/dashboard?redeem=1#redeem")).toBe(
      "/dashboard?redeem=1#redeem",
    );
  });
});
