import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { AccountSettingsForm } from "~/components/dashboard/account-settings-form";
import { EmailChangeForm } from "~/components/dashboard/email-change-form";
import {
  SettingsShell,
  SettingsSkeleton,
} from "~/components/dashboard/settings-shell";
import { redirect } from "~/i18n/navigation";
import { type Locale, routing } from "~/i18n/routing";
import { StudioDestination } from "../../../studio-destination";

type SettingsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: SettingsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({
    locale,
    namespace: "Dashboard.settings",
  });
  return {
    title: t("profileMetadataTitle"),
    robots: { index: false, follow: false },
  };
}

export default function AccountSettingsPage({ params }: SettingsPageProps) {
  return (
    <StudioDestination accountArea accountSection="settings">
      <Suspense fallback={<SettingsSkeleton />}>
        <AccountSettingsContent params={params} />
      </Suspense>
    </StudioDestination>
  );
}

async function AccountSettingsContent({ params }: SettingsPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const session = await getSession();
  const user = session?.user;
  if (!user) {
    redirect({
      href: { pathname: "/auth/login", query: { next: "/dashboard/settings" } },
      locale,
    });
    return null;
  }

  const t = await getTranslations("Dashboard.settings");
  const initialLanguage = hasLocale(routing.locales, user.language)
    ? user.language
    : (locale as Locale);

  return (
    <SettingsShell
      active="profile"
      title={t("profileTitle")}
      description={t("profileDescription")}
    >
      <div className="grid gap-6">
        <AccountSettingsForm
          initialName={user.name}
          initialLanguage={initialLanguage}
        />
        <EmailChangeForm currentEmail={user.email} />
      </div>
    </SettingsShell>
  );
}
