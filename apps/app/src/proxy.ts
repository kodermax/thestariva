import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "~/i18n/routing";

const handleI18nRouting = createMiddleware(routing);

export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;
  const locale =
    routing.locales.find(
      (option) =>
        pathname === `/${option}` || pathname.startsWith(`/${option}/`),
    ) ?? routing.defaultLocale;
  const hasLocalePrefix = locale
    ? pathname === `/${locale}` || pathname.startsWith(`/${locale}/`)
    : false;
  const pathnameWithoutLocale = hasLocalePrefix
    ? pathname.slice(`/${locale}`.length) || "/"
    : pathname;
  const isAuthPath =
    pathnameWithoutLocale === "/auth" ||
    pathnameWithoutLocale.startsWith("/auth/");

  // THIS IS NOT SECURE!
  // This is the recommended approach to optimistically redirect users.
  // Auth is still enforced in each protected page/route.
  if (!sessionCookie && !isAuthPath) {
    return NextResponse.redirect(new URL(`/${locale}/auth/login`, request.url));
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*..*).*)"],
};
