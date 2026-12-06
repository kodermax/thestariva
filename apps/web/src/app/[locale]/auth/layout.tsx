import type { Metadata } from "next";
import { type ReactNode, Suspense } from "react";
import { getSession } from "~/auth/server";
import { redirect } from "~/i18n/navigation";
import { Wordmark } from "../../studio-header";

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
    <div className="studio min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen grid-rows-[auto_1fr]">
        <header className="studio-shell flex min-h-[4.65rem] items-center justify-between border-b border-border">
          <Wordmark />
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
