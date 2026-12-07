import { getSessionCookie } from "better-auth/cookies";
import { type NextRequest, NextResponse } from "next/server";
import createMiddleware from "next-intl/middleware";
import { type Locale, routing } from "~/i18n/routing";

const handleI18nRouting = createMiddleware(routing);
const middlewareLocaleHeader = "x-middleware-request-x-next-intl-locale";

function getPathLocale(pathname: string): Locale | undefined {
  return routing.locales.find(
    (option) => pathname === `/${option}` || pathname.startsWith(`/${option}/`),
  );
}

function isLocale(value: string | null): value is Locale {
  return routing.locales.some((option) => option === value);
}

function isAdminPath(pathname: string) {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}

function redirectPath(request: NextRequest, pathname: string) {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  return NextResponse.redirect(url);
}

function getI18nLocale(
  request: NextRequest,
  response: NextResponse,
  pathname: string,
): Locale {
  const pathLocale = getPathLocale(pathname);
  if (pathLocale) return pathLocale;

  const location = response.headers.get("location");
  if (location) {
    const redirectLocale = getPathLocale(
      new URL(location, request.url).pathname,
    );
    if (redirectLocale) return redirectLocale;
  }

  const headerLocale = response.headers.get(middlewareLocaleHeader);
  if (isLocale(headerLocale)) return headerLocale;

  return routing.defaultLocale;
}

export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request);
  const { pathname } = request.nextUrl;
  const pathLocale = getPathLocale(pathname);
  const pathnameWithoutLocale = pathLocale
    ? pathname.slice(`/${pathLocale}`.length) || "/"
    : pathname;

  if (pathLocale && isAdminPath(pathnameWithoutLocale)) {
    return redirectPath(request, pathnameWithoutLocale);
  }

  if (isAdminPath(pathname)) {
    if (!sessionCookie) {
      return redirectPath(request, "/auth/login");
    }
    return NextResponse.next();
  }

  const i18nResponse = handleI18nRouting(request);
  const isAuthPath =
    pathnameWithoutLocale === "/auth" ||
    pathnameWithoutLocale.startsWith("/auth/");

  // THIS IS NOT SECURE!
  // This is the recommended approach to optimistically redirect users.
  // Auth is still enforced in each protected page/route.
  if (!sessionCookie && !isAuthPath) {
    const locale = getI18nLocale(request, i18nResponse, pathname);
    const loginUrl = new URL(`/${locale}/auth/login`, request.url);
    loginUrl.searchParams.set(
      "next",
      `${pathnameWithoutLocale}${request.nextUrl.search}`,
    );
    return NextResponse.redirect(loginUrl);
  }

  return i18nResponse;
}

export const config = {
  matcher: [
    "/((?!api|_next|_vercel|icon|apple-icon|.*opengraph-image|.*\\..*).*)",
  ],
};
