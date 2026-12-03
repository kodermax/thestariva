import { paths } from "@acme/config";
import { locale as rootLocale } from "next/root-params";
import { type ReactNode, Suspense } from "react";
import { getSession } from "~/auth/server";
import { redirect } from "~/i18n/navigation";

/**
 * Auth pages are static (prerendered); the "already signed in" check reads
 * the session at request time, so it streams in behind its own boundary
 * instead of holding the forms back.
 */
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
    redirect({ href: paths.dashboard.root, locale: await rootLocale() });
  return null;
}
