"use client";

import { useEffect, useRef } from "react";
import { useSession } from "~/auth/client";
import { client } from "~/orpc/react";

const STORAGE_KEY = "thestariva.attribution.v1";
const SUBMITTED_KEY = "thestariva.attribution.submitted.v1";

const campaignKeys = [
  "utmSource",
  "utmMedium",
  "utmCampaign",
  "utmTerm",
  "utmContent",
  "gclid",
  "yclid",
  "fbclid",
  "msclkid",
  "ttclid",
] as const;

type CampaignKey = (typeof campaignKeys)[number];
type StoredAttribution = Partial<
  Record<CampaignKey, string> & {
    landingPage: string;
    referrer: string;
  }
>;

function readStoredAttribution(): StoredAttribution | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAttribution) : null;
  } catch {
    return null;
  }
}

function readCurrentAttribution(): StoredAttribution {
  const params = new URLSearchParams(window.location.search);
  const get = (key: string) => params.get(key) ?? undefined;

  return {
    landingPage: get("landing_page") ?? window.location.href,
    referrer: get("referrer") ?? (document.referrer || undefined),
    utmSource: get("utm_source"),
    utmMedium: get("utm_medium"),
    utmCampaign: get("utm_campaign"),
    utmTerm: get("utm_term"),
    utmContent: get("utm_content"),
    gclid: get("gclid"),
    yclid: get("yclid"),
    fbclid: get("fbclid"),
    msclkid: get("msclkid"),
    ttclid: get("ttclid"),
  };
}

function mergeAttribution(
  stored: StoredAttribution | null,
  current: StoredAttribution,
): StoredAttribution {
  if (!stored) return current;
  const merged: StoredAttribution = { ...stored };
  const storedHasCampaign = campaignKeys.some((key) => stored[key]);
  if (!storedHasCampaign) {
    for (const key of campaignKeys) {
      if (current[key]) merged[key] = current[key];
    }
  }
  if (!merged.landingPage && current.landingPage) {
    merged.landingPage = current.landingPage;
  }
  if (!merged.referrer && current.referrer) merged.referrer = current.referrer;
  return merged;
}

export function AttributionTracker() {
  const { data: session } = useSession();
  const userId = session?.user?.id;
  const sessionId = session?.session?.id;
  const inFlight = useRef(false);

  useEffect(() => {
    const current = readCurrentAttribution();
    const attribution = mergeAttribution(readStoredAttribution(), current);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attribution));

    if (!userId || !sessionId || inFlight.current) return;

    const payload = {
      ...attribution,
      currentPage: window.location.href,
      currentReferrer: document.referrer || undefined,
      clientTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      clientLocale: navigator.language,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
    };
    const payloadHash = JSON.stringify(payload);
    const submittedKey = `${SUBMITTED_KEY}:${userId}:${sessionId}`;
    if (localStorage.getItem(submittedKey) === payloadHash) return;

    inFlight.current = true;
    void client.user
      .trackAttribution(payload)
      .then(() => {
        localStorage.setItem(submittedKey, payloadHash);
      })
      .catch(() => undefined)
      .finally(() => {
        inFlight.current = false;
      });
  }, [userId, sessionId]);

  return null;
}
