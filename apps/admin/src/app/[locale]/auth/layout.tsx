import { paths } from "@thestariva/config";
import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { type ReactNode, Suspense } from "react";
import { getSession } from "~/auth/server";
import { redirect } from "~/i18n/navigation";
import { routing } from "~/i18n/routing";

/**
 * Auth pages are static (prerendered); the "already signed in" check reads
 * the session at request time, so it streams in behind its own boundary
 * instead of holding the forms back.
 */
/**
 * Auth utility pages should never appear in search results.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false } },
};

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      {children}
    </>
  );
}

async function RedirectIfSignedIn() {
  const session = await getSession();
  if (session?.user)
    redirect({
      href: paths.dashboard.root,
      locale: (await rootLocale()) ?? routing.defaultLocale,
    });
  return null;
}
