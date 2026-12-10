type AuthError = { code?: unknown; status?: unknown } | null | undefined;

/**
 * Better Auth answers 429 when its rate limit trips. That body carries no
 * `code`, so the client only sees the status.
 */
export function isTooManyAttempts(error: AuthError) {
  return error?.status === 429;
}

/** The code was guessed too often or has expired; retrying it cannot work. */
export function isSpentCode(error: AuthError) {
  return error?.code === "TOO_MANY_ATTEMPTS" || error?.code === "OTP_EXPIRED";
}
