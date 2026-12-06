import { GoogleAnalytics } from "@next/third-parties/google";
import { APP_CONFIG, env } from "@thestariva/config";
import { cn, Toaster } from "@thestariva/ui";
import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Playfair_Display } from "next/font/google";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { AttributionTracker } from "~/components/analytics/attribution-tracker";
import { routing } from "~/i18n/routing";
import { baseUrl, buildMetadata } from "~/lib/seo";
import { ORPCReactProvider } from "~/orpc/react";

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
  const keywords = t("keywords")
    .split(",")
    .map((keyword) => keyword.trim());

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: t("title"),
      template: `%s | ${APP_CONFIG.name}`,
    },
    description: t("description"),
    applicationName: APP_CONFIG.name,
    generator: "Next.js",
    formatDetection: { telephone: false },
    ...buildMetadata({
      locale,
      path: "",
      title: t("title"),
      description: t("description"),
      keywords,
    }),
  };
}

export const viewport: Viewport = {
  themeColor: "white",
};

const geistSans = Geist({
  subsets: ["latin", "cyrillic"],
  variable: "--font-geist-sans",
});
const geistMono = Geist_Mono({
  subsets: ["latin", "cyrillic"],
  variable: "--font-geist-mono",
});
const display = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  variable: "--font-playfair-display",
});

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const t = await getTranslations({ locale, namespace: "Metadata" });
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        name: APP_CONFIG.name,
        url: baseUrl,
      },
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        name: t("title"),
        description: t("description"),
        url: baseUrl,
        inLanguage: locale,
        publisher: { "@id": `${baseUrl}/#organization` },
      },
    ],
  };

  return (
    <html lang={locale} suppressHydrationWarning>
      <body
        className={cn(
          "bg-background text-foreground min-h-screen font-sans antialiased",
          geistSans.variable,
          geistMono.variable,
          display.variable,
        )}
      >
        {(env.VERCEL_ENV ?? env.NODE_ENV) === "production" ? (
          <GoogleAnalytics gaId="G-8S6065Y07H" />
        ) : null}
        <script
          type="application/ld+json"
          // biome-ignore lint/security/noDangerouslySetInnerHtml: JSON-LD structured data
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <NextIntlClientProvider>
          <ORPCReactProvider>
            <AttributionTracker />
            {children}
          </ORPCReactProvider>
          <Toaster />
        </NextIntlClientProvider>
        <Analytics />
      </body>
    </html>
  );
}
