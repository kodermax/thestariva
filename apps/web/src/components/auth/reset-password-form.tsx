"use client";

import { ShieldAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";
import {
  authFieldClass,
  authFieldLabelClass,
  authHeadingClass,
  authPanelClass,
  authSubClass,
  authTitleClass,
  FieldError,
  FormError,
  PasswordInput,
  SubmitButton,
} from "./shared";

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
      // The sign-in page confirms the change; this page is left behind.
      router.push({ pathname: "/auth/login", query: { reset: "1" } });
    } catch {
      setFormError(t("reset.failed"));
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return (
      <div className={authPanelClass} data-studio-reveal="">
        <div className={authHeadingClass}>
          <div className="grid size-14 place-items-center rounded-full bg-clay text-primary [&_svg]:size-6">
            <ShieldAlert aria-hidden="true" />
          </div>
          <h1 className={authTitleClass}>{t("reset.invalidLinkTitle")}</h1>
          <p className={authSubClass}>{t("reset.invalidLinkBody")}</p>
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
    <div className={authPanelClass} data-studio-reveal="">
      <div className={authHeadingClass}>
        <h1 className={authTitleClass}>{t("reset.title")}</h1>
        <p className={authSubClass}>{t("reset.subtitle")}</p>
      </div>

      <form className="grid gap-4" onSubmit={submit} noValidate>
        {formError && <FormError>{formError}</FormError>}
        <div className={authFieldClass}>
          <label className={authFieldLabelClass} htmlFor="reset-password">
            {t("newPassword")}
          </label>
          <PasswordInput
            id="reset-password"
            value={password}
            onChange={setPassword}
            autoComplete="new-password"
            invalid={!!passwordError}
            describedBy="reset-help"
          />
          {passwordError ? (
            <FieldError id="reset-help" role="alert">
              {passwordError}
            </FieldError>
          ) : (
            <p id="reset-help" className="text-sm text-muted-foreground">
              {t("passwordHint")}
            </p>
          )}
        </div>
        <div className={authFieldClass}>
          <label className={authFieldLabelClass} htmlFor="reset-confirm">
            {t("confirmPassword")}
          </label>
          <PasswordInput
            id="reset-confirm"
            value={confirmPassword}
            onChange={setConfirmPassword}
            autoComplete="new-password"
            invalid={!!confirmError}
            describedBy={confirmError ? "confirm-error" : undefined}
          />
          <FieldError id="confirm-error" role="alert">
            {confirmError}
          </FieldError>
        </div>
        <SubmitButton loading={loading}>
          {loading ? t("reset.saving") : t("reset.submit")}
        </SubmitButton>
      </form>
    </div>
  );
}
