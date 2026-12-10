import { type Database, eq, verification } from "@thestariva/db";

import type { Auth } from ".";

type NewAccount = {
  email: string;
  name: string;
  /** Request headers of the sign-in; a client IP is added when missing. */
  headers?: Headers;
};

/**
 * Creates an account the way the product allows since password sign-up is
 * closed: a sign-in code proves the address and the sign-in opens a session.
 * For tests only: it reads the code straight from the database.
 */
export async function signUpWithCode(
  auth: Auth,
  db: Database,
  { email, name, headers = new Headers() }: NewAccount,
) {
  // The code endpoint allows three sends a minute per IP.
  const client = new Headers(headers);
  if (!client.has("x-forwarded-for")) {
    client.set("x-forwarded-for", crypto.randomUUID());
  }

  await auth.api.sendVerificationOTP({
    body: { email, type: "sign-in" },
    headers: client,
  });
  // Better Auth keeps the pending code in this table while it is valid.
  const [stored] = await db
    .select({ value: verification.value })
    .from(verification)
    .where(eq(verification.identifier, `sign-in-otp-${email}`));
  // The row holds "<code>:<failed attempts>".
  const code = stored?.value.split(":")[0];
  if (!code) {
    throw new Error(`No sign-in code was issued for ${email}`);
  }

  return auth.api.signInEmailOTP({
    body: { email, otp: code, name },
    headers: client,
    returnHeaders: true,
  });
}
