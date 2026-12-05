"use client";

import { ShieldAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";
import { FieldError, FormError, PasswordInput, SubmitButton } from "./shared";

export function ResetPasswordForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();
  const [confirmError, setConfirmError] = useState<string>();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    let valid = true;
    if (password.length < 8) {
      setPasswordError(t("passwordTooShort"));
      valid = false;
    } else {
      setPasswordError(undefined);
    }
    if (confirmPassword !== password) {
      setConfirmError(t("passwordsDoNotMatch"));
      valid = false;
    } else {
      setConfirmError(undefined);
    }
    if (!valid || !token) return;
    setLoading(true);
    try {
      const { error } = await authClient.resetPassword({
        newPassword: password,
        token,
      });
      if (error) {
        setFormError(t("reset.failed"));
        return;
      }
      router.push("/auth/login");
    } catch {
      setFormError(t("reset.failed"));
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className="studio-auth-panel" data-studio-reveal="">
        <div className="studio-auth-heading">
          <div className="studio-auth-icon">
            <ShieldAlert aria-hidden="true" />
          </div>
          <h1 className="studio-destination-subtitle">
            {t("reset.invalidLinkTitle")}
          </h1>
          <p className="studio-auth-sub">{t("reset.invalidLinkBody")}</p>
        </div>
        <Link
          className="studio-button studio-dark w-full"
          href="/auth/forgot-password"
        >
          {t("reset.requestNewLink")}
        </Link>
      </div>
    );
  }

  return (
    <div className="studio-auth-panel" data-studio-reveal="">
      <div className="studio-auth-heading">
        <h1 className="studio-destination-subtitle">{t("reset.title")}</h1>
        <p className="studio-auth-sub">{t("reset.subtitle")}</p>
      </div>

      <form className="grid gap-4" onSubmit={submit} noValidate>
        {formError && <FormError>{formError}</FormError>}
        <div className="studio-field">
          <label className="studio-field-label" htmlFor="reset-password">
            {t("newPassword")}
          </label>
          <PasswordInput
            id="reset-password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            invalid={!!passwordError}
          />
          {passwordError ? (
            <FieldError>{passwordError}</FieldError>
          ) : (
            <p className="text-xs text-muted-foreground">{t("passwordHint")}</p>
          )}
        </div>
        <div className="studio-field">
          <label className="studio-field-label" htmlFor="reset-confirm">
            {t("confirmPassword")}
          </label>
          <PasswordInput
            id="reset-confirm"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            invalid={!!confirmError}
          />
          <FieldError>{confirmError}</FieldError>
        </div>
        <SubmitButton loading={loading}>
          {loading ? t("reset.saving") : t("reset.submit")}
        </SubmitButton>
      </form>
    </div>
  );
}
