import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { getSession } from "~/auth/server";
import { Link, redirect } from "~/i18n/navigation";
import { BrandMark } from "~/lib/brand";
import { SITE_NAME } from "~/lib/site";

/**
 * Auth utility pages should never appear in search results.
 */
export const metadata: Metadata = {
  robots: { index: false, follow: false, googleBot: { index: false } },
};

export default async function AuthLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  return (
    <div className="studio">
      <div className="grid min-h-screen grid-rows-[auto_1fr]">
        <header className="studio-shell flex min-h-[4.65rem] items-center justify-between border-b border-border">
          <Link className="studio-wordmark" href="/" aria-label={SITE_NAME}>
            <span className="studio-wordmark-icon">
              <BrandMark size={24} />
            </span>
            {SITE_NAME}
          </Link>
        </header>
        <main className="flex items-start justify-center py-[clamp(2.5rem,7vh,5.5rem)]">
          {/*
           * The "already signed in" check reads the session at request time,
           * so it streams in behind its own boundary instead of holding the
           * static forms back.
           */}
          <Suspense fallback={null}>
            <RedirectIfSignedIn locale={locale} />
          </Suspense>
          {children}
        </main>
      </div>
    </div>
  );
}

async function RedirectIfSignedIn({ locale }: { locale: string }) {
  const session = await getSession();
  if (session?.user) redirect({ href: "/dashboard", locale });
  return null;
}
