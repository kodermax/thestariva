import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { LegalDocument } from "~/app/legal-document";
import { languageAlternates, localizedPath } from "~/i18n/metadata";
import { routing } from "~/i18n/routing";

type PrivacyPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: PrivacyPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Privacy" });
  return {
    title: t("metadataTitle"),
    alternates: {
      canonical: localizedPath(locale, "/privacy"),
      languages: languageAlternates("/privacy"),
    },
  };
}

export default function PrivacyPage() {
  return <LegalDocument page="privacy" />;
}
