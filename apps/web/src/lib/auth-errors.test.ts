import { describe, expect, it } from "bun:test";
import { isSpentCode, isTooManyAttempts } from "./auth-errors";

describe("auth error helpers", () => {
  it("recognizes the rate limit by status, since the body has no code", () => {
    expect(isTooManyAttempts({ status: 429 })).toBe(true);
    expect(isTooManyAttempts({ code: "INVALID_EMAIL_OR_PASSWORD" })).toBe(
      false,
    );
    expect(isTooManyAttempts(null)).toBe(false);
  });

  it("recognizes a code that cannot be used anymore", () => {
    expect(isSpentCode({ code: "TOO_MANY_ATTEMPTS" })).toBe(true);
    expect(isSpentCode({ code: "OTP_EXPIRED" })).toBe(true);
    expect(isSpentCode({ code: "INVALID_OTP" })).toBe(false);
    expect(isSpentCode(undefined)).toBe(false);
  });
});
