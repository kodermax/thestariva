import { describe, expect, it } from "bun:test";

import { createMediaToken, verifyMediaToken } from "./media-token";

const input = {
  lessonId: "lesson-1",
  userId: "user-1",
  masterclassId: "masterclass-1",
  videoVersion: "v1",
};

describe("media tokens", () => {
  it("round-trips a signed playback payload", () => {
    const token = createMediaToken(input);

    expect(verifyMediaToken(token)).toMatchObject(input);
  });

  it("rejects tampered payloads and signatures", () => {
    const token = createMediaToken(input);
    const [payload, signature] = token.split(".");
    const tamperedPayload = `${payload?.slice(0, -1)}x`;
    const tamperedSignature = `${signature?.slice(0, -1)}x`;

    expect(verifyMediaToken(`${tamperedPayload}.${signature}`)).toBeNull();
    expect(verifyMediaToken(`${payload}.${tamperedSignature}`)).toBeNull();
  });

  it("rejects expired and malformed tokens", () => {
    expect(verifyMediaToken(createMediaToken(input, -1))).toBeNull();
    expect(verifyMediaToken("not-a-token")).toBeNull();
    expect(verifyMediaToken(null)).toBeNull();
  });
});
