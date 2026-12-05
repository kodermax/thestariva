import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { call, isDefinedError } from "@orpc/server";

import { createSession, setupTestApi } from "../../../test/helpers";
import { userRouter } from ".";

let api: Awaited<ReturnType<typeof setupTestApi>>;

beforeAll(async () => {
  api = await setupTestApi();
});
afterAll(() => api.close());

describe("user.me", () => {
  it("rejects anonymous callers", async () => {
    const promise = call(userRouter.me, undefined, {
      context: api.context(),
    });

    await expect(promise).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  });

  it("returns the session user's row", async () => {
    const session = await createSession(api.db, { name: "Ada" });
    const me = await call(userRouter.me, undefined, {
      context: api.context(session),
    });

    expect(me?.id).toBe(session.user.id);
    expect(me?.name).toBe("Ada");
  });
});

describe("user.updateAccount", () => {
  it("updates only the caller's row", async () => {
    const caller = await createSession(api.db, { name: "Before" });
    const other = await createSession(api.db, { name: "Untouched" });

    await call(
      userRouter.updateAccount,
      { name: "After", language: "ru" },
      { context: api.context(caller) },
    );

    const updated = await call(userRouter.me, undefined, {
      context: api.context(caller),
    });
    const untouched = await call(userRouter.me, undefined, {
      context: api.context(other),
    });

    expect(updated).toMatchObject({ name: "After", language: "ru" });
    expect(untouched?.name).toBe("Untouched");
  });
});

describe("user.updateProfile", () => {
  it("returns a typed CONFLICT when the email is taken", async () => {
    const caller = await createSession(api.db);
    const other = await createSession(api.db);

    const error = await call(
      userRouter.updateProfile,
      { username: "caller", email: other.user.email },
      { context: api.context(caller) },
    ).catch((e) => e);

    expect(isDefinedError(error)).toBe(true);
    expect(error.code).toBe("CONFLICT");
    expect(error.data).toEqual({ field: "email" });
  });

  it("updates the profile when the email is free", async () => {
    const caller = await createSession(api.db);

    await call(
      userRouter.updateProfile,
      { username: "renamed", email: `${crypto.randomUUID()}@test.local` },
      { context: api.context(caller) },
    );

    const me = await call(userRouter.me, undefined, {
      context: api.context(caller),
    });
    expect(me?.username).toBe("renamed");
  });
});

describe("user.trackAttribution", () => {
  it("stores first-touch campaign data and refreshes last-seen metadata", async () => {
    const session = await createSession(api.db);
    const context = api.context(session);
    context.headers = new Headers({
      "cf-connecting-ip": "203.0.113.10",
      "user-agent": "Mozilla/5.0 Chrome Test",
      "x-vercel-ip-city": "%D0%9C%D0%BE%D1%81%D0%BA%D0%B2%D0%B0",
      "x-vercel-ip-country": "RU",
      "accept-language": "ru-RU,ru;q=0.9",
    });

    const created = await call(
      userRouter.trackAttribution,
      {
        landingPage:
          "https://thestariva.com/?utm_source=yandex&utm_campaign=spring",
        currentPage: "https://app.thestariva.com/dashboard",
        referrer: "https://yandex.ru/search",
        utmSource: "yandex",
        utmCampaign: "spring",
        yclid: "click-1",
        clientTimezone: "Europe/Moscow",
        clientLocale: "ru-RU",
        screenWidth: 1440,
        screenHeight: 900,
      },
      { context },
    );

    expect(created).toMatchObject({
      userId: session.user.id,
      firstIpAddress: "203.0.113.10",
      firstCity: "Москва",
      firstCountry: "RU",
      utmSource: "yandex",
      utmCampaign: "spring",
      yclid: "click-1",
      clientTimezone: "Europe/Moscow",
      screenWidth: 1440,
    });

    context.headers = new Headers({
      "cf-connecting-ip": "198.51.100.20",
      "user-agent": "Mozilla/5.0 Safari Test",
    });
    const updated = await call(
      userRouter.trackAttribution,
      {
        landingPage: "https://thestariva.com/?utm_source=google",
        currentPage: "https://app.thestariva.com/settings",
        utmSource: "google",
      },
      { context },
    );

    expect(updated).toMatchObject({
      firstIpAddress: "203.0.113.10",
      lastIpAddress: "198.51.100.20",
      utmSource: "yandex",
      lastLandingPage: "https://app.thestariva.com/settings",
    });
  });

  it("uses request metadata for last touch before session metadata", async () => {
    const session = await createSession(api.db, {
      session: {
        ipAddress: "192.0.2.10",
        city: "Санкт-Петербург",
        region: "SPE",
        country: "RU",
        userAgent: "Session User Agent",
      },
    });
    const context = api.context(session);
    context.headers = new Headers({
      "cf-connecting-ip": "203.0.113.30",
      "user-agent": "Request User Agent",
      "x-vercel-ip-city": "Paris",
      "x-vercel-ip-country-region": "IDF",
      "x-vercel-ip-country": "FR",
    });

    const result = await call(
      userRouter.trackAttribution,
      { currentPage: "https://app.thestariva.com/dashboard" },
      { context },
    );

    expect(result).toMatchObject({
      firstIpAddress: "192.0.2.10",
      firstCity: "Санкт-Петербург",
      firstRegion: "SPE",
      firstCountry: "RU",
      firstUserAgent: "Session User Agent",
      lastIpAddress: "203.0.113.30",
      lastCity: "Paris",
      lastRegion: "IDF",
      lastCountry: "FR",
      lastUserAgent: "Request User Agent",
    });
  });
});
