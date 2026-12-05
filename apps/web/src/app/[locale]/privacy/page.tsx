import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { languageAlternates, localizedPath } from "~/i18n/metadata";
import { routing } from "~/i18n/routing";
import { StudioDestination } from "../../studio-destination";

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

export default async function PrivacyPage() {
  const t = await getTranslations("Privacy");

  return (
    <StudioDestination>
      <section className="grid max-w-xl gap-5">
        <h1 className="studio-destination-title">{t("title")}</h1>
        <p className="studio-intro">{t("pending")}</p>
        <h2 className="studio-destination-subtitle" data-studio-reveal="">
          {t("usingTitle")}
        </h2>
        <p className="studio-intro" data-studio-reveal="">
          {t("usingBody")}
        </p>
        <p className="studio-intro" data-studio-reveal="">
          {t("paymentsBody")}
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
