import {
  type EmailLocale,
  emailLocalesFromAcceptLanguage,
  resolveEmailLocale,
} from "@thestariva/config";

function readLocaleCookie(headers: Headers | undefined) {
  const cookieHeader = headers?.get("cookie");
  if (!cookieHeader) return;

  for (const part of cookieHeader.split(";")) {
    const separator = part.indexOf("=");
    if (separator === -1) continue;
    const name = part.slice(0, separator).trim();
    if (name !== "NEXT_LOCALE") continue;

    const value = part.slice(separator + 1).trim();
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
}

/**
 * Chooses the transactional-email locale for an auth event.
 *
 * A saved account preference wins because it is deliberate. For sign-up and
 * other anonymous flows, the next-intl locale cookie reflects the localized
 * page the person came from; Accept-Language is the final browser hint.
 */
export function resolveAuthEmailLocale({
  userLanguage,
  headers,
}: {
  userLanguage?: unknown;
  headers?: Headers;
}): EmailLocale {
  return resolveEmailLocale(
    typeof userLanguage === "string" ? userLanguage : undefined,
    readLocaleCookie(headers),
    ...emailLocalesFromAcceptLanguage(headers?.get("accept-language")),
  );
}
