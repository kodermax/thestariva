import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { routing } from "~/i18n/routing";
import { StudioDestination } from "../../studio-destination";

type DashboardPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: DashboardPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({ locale, namespace: "Dashboard" });
  return {
    title: t("metadataTitle"),
    robots: { index: false, follow: false },
  };
}

export default async function RedeemPage() {
  const t = await getTranslations("Dashboard");

  return (
    <StudioDestination>
      <section className="grid max-w-xl justify-items-start gap-5">
        <h1 className="studio-destination-title">{t("title")}</h1>
        <p className="studio-intro" data-studio-reveal="">
          {t("body")}
        </p>
        <a
          className="studio-button studio-primary"
          data-studio-reveal=""
          href="mailto:hello@thestariva.com?subject=Studio%20access%20help"
        >
          {t("contactSupport")}
        </a>
        <a className="studio-text-link" href="/login" data-studio-reveal="">
          {t("signIn")}
        </a>
      </section>
    </StudioDestination>
  );
}
