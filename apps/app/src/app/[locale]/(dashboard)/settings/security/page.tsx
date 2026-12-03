import { getTranslations } from "next-intl/server";
import { PasswordForm } from "~/components/settings/password-form";
import {
  SettingsHeader,
  SettingsShell,
} from "~/components/settings/settings-shell";
import { SettingsSidebar } from "~/components/settings/settings-sidebar";

export default async function SettingsSecurityPage() {
  const t = await getTranslations("Settings.passwordForm");
  return (
    <SettingsShell header={<SettingsHeader />} sidebar={<SettingsSidebar />}>
      <div className="flex flex-col gap-1 pb-6">
        <h2 className="text-lg font-semibold tracking-tight">{t("title")}</h2>
        <p className="text-muted-foreground text-sm">{t("description")}</p>
      </div>
      <PasswordForm />
    </SettingsShell>
  );
}
