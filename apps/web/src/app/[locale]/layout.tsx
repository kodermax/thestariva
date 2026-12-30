import type { Metadata, Viewport } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { languageAlternates } from "~/i18n/metadata";
import { routing } from "~/i18n/routing";
import { SITE_NAME, SITE_URL } from "~/lib/site";
import { StudioMotion } from "../studio-motion";

import "~/app/styles.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Metadata" });

  return {
    metadataBase: new URL(SITE_URL),
    appleWebApp: { capable: true, title: SITE_NAME },
    title: {
      default: t("title"),
      template: `%s | ${SITE_NAME}`,
    },
    description: t("description"),
    alternates: {
      languages: languageAlternates(),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#fcfcf8",
};

const studioSans = Manrope({
  subsets: ["latin", "cyrillic"],
  variable: "--font-geist-sans",
});

const studioSerif = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  variable: "--font-studio-serif",
});

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  return (
    <html lang={locale}>
      <body
        className={`${studioSans.variable} ${studioSerif.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        <NextIntlClientProvider>
          {children}
          <StudioMotion />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
