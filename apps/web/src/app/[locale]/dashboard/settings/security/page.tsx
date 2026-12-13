import {
  and,
  account as authAccount,
  session as authSession,
  db,
  desc,
  eq,
  gt,
} from "@thestariva/db";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { ActiveSessionsCard } from "~/components/dashboard/active-sessions-card";
import { PasswordSettingsForm } from "~/components/dashboard/password-settings-form";
import {
  SettingsShell,
  SettingsSkeleton,
} from "~/components/dashboard/settings-shell";
import { redirect } from "~/i18n/navigation";
import { routing } from "~/i18n/routing";
import { formatDateTime } from "~/lib/datetime";
import { StudioDestination } from "../../../../studio-destination";

type SecuritySettingsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({
  params,
}: SecuritySettingsPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations({
    locale,
    namespace: "Dashboard.settings",
  });
  return {
    title: t("securityMetadataTitle"),
    robots: { index: false, follow: false },
  };
}

export default function SecuritySettingsPage({
  params,
}: SecuritySettingsPageProps) {
  return (
    <StudioDestination accountArea accountSection="settings">
      <Suspense fallback={<SettingsSkeleton />}>
        <SecuritySettingsContent params={params} />
      </Suspense>
    </StudioDestination>
  );
}

function describeUserAgent(userAgent: string | null) {
  if (!userAgent) return { device: null, mobile: false };
  const browser = userAgent.includes("Edg/")
    ? "Edge"
    : userAgent.includes("Firefox/")
      ? "Firefox"
      : userAgent.includes("Chrome/")
        ? "Chrome"
        : userAgent.includes("Safari/")
          ? "Safari"
          : "Browser";
  const os = userAgent.includes("Windows")
    ? "Windows"
    : userAgent.includes("Mac OS")
      ? "macOS"
      : userAgent.includes("Android")
        ? "Android"
        : userAgent.includes("iPhone") || userAgent.includes("iPad")
          ? "iOS"
          : userAgent.includes("Linux")
            ? "Linux"
            : null;
  return {
    device: os ? `${browser} · ${os}` : browser,
    mobile: /Mobi|Android|iPhone|iPad/i.test(userAgent),
  };
}

async function SecuritySettingsContent({ params }: SecuritySettingsPageProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();

  const session = await getSession();
  const user = session?.user;
  if (!user) {
    redirect({
      href: {
        pathname: "/auth/login",
        query: { next: "/dashboard/settings/security" },
      },
      locale,
    });
    return null;
  }

  const [credentialAccount] = await db
    .select({ password: authAccount.password })
    .from(authAccount)
    .where(
      and(
        eq(authAccount.userId, user.id),
        eq(authAccount.providerId, "credential"),
      ),
    )
    .limit(1);
  // `updatedAt` is not last activity: Better Auth only touches it to extend
  // the session, days apart. When it started is the fact the row can state.
  const sessionRows = await db
    .select({
      id: authSession.id,
      createdAt: authSession.createdAt,
      userAgent: authSession.userAgent,
      city: authSession.city,
      region: authSession.region,
      country: authSession.country,
    })
    .from(authSession)
    .where(
      and(
        eq(authSession.userId, user.id),
        gt(authSession.expiresAt, new Date()),
      ),
    )
    .orderBy(desc(authSession.createdAt))
    .limit(10);
  const t = await getTranslations("Dashboard.settings");
  const sessionItems = sessionRows.map((row) => {
    const device = describeUserAgent(row.userAgent);
    const location = [row.city, row.region, row.country]
      .filter(Boolean)
      .join(", ");
    return {
      id: row.id,
      current: row.id === session.session.id,
      device: device.device ?? t("sessions.unknownDevice"),
      mobile: device.mobile,
      location: location || undefined,
      signedInAt: row.createdAt.toISOString(),
      // The server cannot know the viewer's clock; the browser restates it.
      signedInAtLabel: formatDateTime(row.createdAt, locale, "UTC"),
    };
  });

  return (
    <SettingsShell
      active="security"
      title={t("securityTitle")}
      description={t("securityDescription")}
    >
      <div className="grid gap-6">
        <PasswordSettingsForm hasPassword={!!credentialAccount?.password} />
        <ActiveSessionsCard items={sessionItems} />
      </div>
    </SettingsShell>
  );
}
