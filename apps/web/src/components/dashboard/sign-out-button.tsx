"use client";

import { LogOut } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "~/auth/client";
import { useRouter } from "~/i18n/navigation";

export function SignOutButton() {
  const t = useTranslations("Dashboard");
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);
    await authClient.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      className="studio-button studio-outline studio-button-sm"
      onClick={signOut}
      disabled={loading}
    >
      <LogOut aria-hidden="true" />
      {loading ? t("signingOut") : t("signOut")}
    </button>
  );
}
