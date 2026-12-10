import { paths } from "@thestariva/config";
import { and, account as authAccount, db, eq } from "@thestariva/db";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { PasswordForm } from "~/components/settings/password-form";
import {
  SettingsFormSkeleton,
  SettingsHeader,
  SettingsShell,
} from "~/components/settings/settings-shell";
import { SettingsSidebar } from "~/components/settings/settings-sidebar";
import { redirect } from "~/i18n/navigation";
import { routing } from "~/i18n/routing";

export default function SettingsSecurityPage() {
  return (
    <SettingsShell header={<SettingsHeader />} sidebar={<SettingsSidebar />}>
      <Suspense fallback={<SettingsFormSkeleton />}>
        <PasswordSettings />
      </Suspense>
    </SettingsShell>
  );
}

async function PasswordSettings() {
  const session = await getSession();
  if (!session?.user) {
    return redirect({
      href: paths.auth.login,
      locale: (await rootLocale()) ?? routing.defaultLocale,
    });
  }

  const [credentialAccount] = await db
    .select({ password: authAccount.password })
    .from(authAccount)
    .where(
      and(
        eq(authAccount.userId, session.user.id),
        eq(authAccount.providerId, "credential"),
      ),
    )
    .limit(1);
  const hasPassword = !!credentialAccount?.password;
  const t = await getTranslations("Settings.passwordForm");

  return (
    <>
      <div className="flex flex-col gap-1 pb-6">
        <h2 className="text-lg font-semibold tracking-tight">
          {hasPassword ? t("title") : t("createTitle")}
        </h2>
        <p className="text-muted-foreground text-sm">
          {hasPassword ? t("description") : t("createDescription")}
        </p>
      </div>
      <PasswordForm hasPassword={hasPassword} />
    </>
  );
}
