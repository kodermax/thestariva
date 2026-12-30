import type { Metadata } from "next";
import Image from "next/image";
import { type ReactNode, Suspense } from "react";
import { getSession } from "~/auth/server";
import { redirect } from "~/i18n/navigation";
import { LocaleSwitcher } from "../../locale-switcher";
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
    <div className="studio studio-learning min-h-svh bg-background text-foreground">
      <div className="studio-shell grid min-h-svh grid-rows-[auto_1fr] pb-8">
        <header className="relative z-10 flex min-h-20 items-center justify-between gap-2 lg:min-h-24">
          <Wordmark />
          <Suspense fallback={null}>
            <LocaleSwitcher triggerClassName="min-h-11" />
          </Suspense>
        </header>
        <main className="grid grid-cols-1 items-center gap-8 self-start md:self-center min-[900px]:grid-cols-[0.92fr_1.08fr]">
          <div className="hidden self-stretch rounded-[2rem] bg-clay p-[clamp(1.5rem,3vw,3rem)] min-[900px]:grid">
            <div className="relative min-h-[clamp(30rem,68svh,48rem)] overflow-hidden rounded-b-2xl rounded-t-full">
              <Image
                src="/images/woven-lantern-cover.webp"
                alt=""
                fill
                sizes="(max-width: 899px) 1px, (max-width: 1400px) 40vw, 520px"
                className="object-cover"
              />
            </div>
          </div>
          <div className="mx-auto w-full min-w-0 max-w-[26rem] py-5 sm:py-8">
            {/*
             * The "already signed in" check reads the session at request time,
             * so it streams in behind its own boundary instead of holding the
             * static forms back.
             */}
            <Suspense fallback={null}>
              <RedirectIfSignedIn locale={locale} />
            </Suspense>
            {children}
          </div>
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
