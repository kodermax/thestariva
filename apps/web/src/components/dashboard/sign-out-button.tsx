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
  const [error, setError] = useState(false);

  async function signOut() {
    setLoading(true);
    setError(false);
    try {
      const { error: signOutError } = await authClient.signOut();
      if (signOutError) {
        setError(true);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid justify-items-end gap-2">
      <button
        type="button"
        className="studio-button studio-outline studio-button-sm"
        onClick={signOut}
        disabled={loading}
      >
        <LogOut aria-hidden="true" />
        {loading ? t("signingOut") : t("signOut")}
      </button>
      {error ? (
        <p
          role="alert"
          className="max-w-56 text-right text-[0.78rem] leading-[1.4] text-[#b4472f]"
        >
          {t("signOutFailed")}
        </p>
      ) : null}
    </div>
  );
}
