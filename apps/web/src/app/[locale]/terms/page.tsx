import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { LegalDocument } from "~/app/legal-document";
import { languageAlternates, localizedPath } from "~/i18n/metadata";
import { routing } from "~/i18n/routing";

type TermsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: TermsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Terms" });
  return {
    title: t("metadataTitle"),
    alternates: {
      canonical: localizedPath(locale, "/terms"),
      languages: languageAlternates("/terms"),
    },
  };
}

export default function TermsPage() {
  return <LegalDocument page="terms" />;
}
