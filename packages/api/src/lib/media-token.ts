import { createHmac, timingSafeEqual } from "node:crypto";

import { env } from "@thestariva/config";

const MEDIA_TOKEN_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

export interface MediaTokenPayload {
  lessonId: string;
  userId: string;
  masterclassId: string;
  videoVersion: string;
  expiresAt: number;
}

function base64Url(input: Buffer | string) {
  return Buffer.from(input).toString("base64url");
}

function signPayload(encodedPayload: string, secret: string) {
  return createHmac("sha256", secret)
    .update(encodedPayload)
    .digest("base64url");
}

function mediaSecret() {
  if (!env.AUTH_SECRET) {
    throw new Error("AUTH_SECRET is required to sign lesson media URLs");
  }
  return env.AUTH_SECRET;
}

/**
 * Short-lived, tamper-proof token embedded in HLS playlist/segment URLs. It
 * lets the media proxy avoid a database lookup for every 6-second segment
 * while still making links expire and hard to mint without an entitled session.
 */
export function createMediaToken(
  input: Omit<MediaTokenPayload, "expiresAt">,
  ttlMs = MEDIA_TOKEN_TTL_MS,
) {
  const payload: MediaTokenPayload = {
    ...input,
    expiresAt: Date.now() + ttlMs,
  };
  const encodedPayload = base64Url(JSON.stringify(payload));
  const signature = signPayload(encodedPayload, mediaSecret());
  return `${encodedPayload}.${signature}`;
}

export function verifyMediaToken(token: string | null | undefined) {
  if (!token) return null;
  const [encodedPayload, signature] = token.split(".");
  if (!encodedPayload || !signature) return null;

  let secret: string;
  try {
    secret = mediaSecret();
  } catch {
    return null;
  }

  const expected = signPayload(encodedPayload, secret);
  const actualBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);
  if (
    actualBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(actualBuffer, expectedBuffer)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString(),
    ) as MediaTokenPayload;
    if (
      typeof payload.lessonId !== "string" ||
      typeof payload.userId !== "string" ||
      typeof payload.masterclassId !== "string" ||
      typeof payload.videoVersion !== "string" ||
      typeof payload.expiresAt !== "number" ||
      payload.expiresAt <= Date.now()
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}
