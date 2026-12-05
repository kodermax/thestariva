import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { languageAlternates, localizedPath } from "~/i18n/metadata";
import { routing } from "~/i18n/routing";
import { SITE_NAME } from "~/lib/site";
import { StudioDestination } from "../../studio-destination";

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

export default async function TermsPage() {
  const t = await getTranslations("Terms");

  return (
    <StudioDestination>
      <section className="grid max-w-xl gap-5">
        <h1 className="studio-destination-title">{t("title")}</h1>
        <p className="studio-intro">{t("pending")}</p>
        <h2 className="studio-destination-subtitle" data-studio-reveal="">
          {t("purchasesTitle")}
        </h2>
        <p className="studio-intro" data-studio-reveal="">
          {t("purchasesBody", { siteName: SITE_NAME })}
        </p>
        <p className="studio-intro" data-studio-reveal="">
          {t("questionsBody")}{" "}
          <a className="studio-text-link" href="mailto:hello@thestariva.com">
            hello@thestariva.com
          </a>
          .
        </p>
      </section>
    </StudioDestination>
  );
}
