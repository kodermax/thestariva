"use client";

import { ArrowLeft, MailCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "~/auth/client";
import { localizedPath } from "~/i18n/metadata";
import { Link } from "~/i18n/navigation";
import {
  authFieldClass,
  authFieldLabelClass,
  authHeadingClass,
  authInputClass,
  authNoteClass,
  authPanelClass,
  authSubClass,
  authTitleClass,
  FieldError,
  FormError,
  SubmitButton,
} from "./shared";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function ForgotPasswordForm() {
  const t = useTranslations("Auth");
  const locale = useLocale();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [emailError, setEmailError] = useState<string>();

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    if (!EMAIL_PATTERN.test(email.trim())) {
      setEmailError(t("invalidEmail"));
      return;
    }
    setEmailError(undefined);
    setLoading(true);
    try {
      const { error } = await authClient.requestPasswordReset({
        email: email.trim(),
        redirectTo: localizedPath(locale, "/auth/reset-password"),
      });
      if (error) {
        setFormError(t("forgot.sendFailed"));
        return;
      }
      setSent(true);
    } catch {
      setFormError(t("forgot.sendFailed"));
    } finally {
      setLoading(false);
    }
  }

  if (sent) {
    return (
      <div className={authPanelClass} data-studio-reveal="">
        <div className={authHeadingClass}>
          <div className="grid size-14 place-items-center rounded-full bg-clay text-primary [&_svg]:size-6">
            <MailCheck aria-hidden="true" />
          </div>
          <h1 className={authTitleClass}>{t("forgot.sentTitle")}</h1>
          <p className={authSubClass}>
            {t("forgot.sentBody", { email: email.trim() })}
          </p>
        </div>
        <p className={authNoteClass}>
          <Link href="/auth/login">{t("forgot.backToSignIn")}</Link>
        </p>
      </div>
    );
  }

  return (
    <div className={authPanelClass} data-studio-reveal="">
      <div className={authHeadingClass}>
        <h1 className={authTitleClass}>{t("forgot.title")}</h1>
        <p className={authSubClass}>{t("forgot.subtitle")}</p>
      </div>

      <form className="grid gap-4" onSubmit={submit} noValidate>
        {formError && <FormError>{formError}</FormError>}
        <div className={authFieldClass}>
          <label className={authFieldLabelClass} htmlFor="forgot-email">
            {t("email")}
          </label>
          <input
            id="forgot-email"
            className={authInputClass}
            type="email"
            inputMode="email"
            autoComplete="email"
            spellCheck={false}
            placeholder={t("emailPlaceholder")}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={!!emailError}
            aria-describedby={emailError ? "forgot-error" : undefined}
          />
          <FieldError id="forgot-error" role="alert">
            {emailError}
          </FieldError>
        </div>
        <SubmitButton loading={loading}>
          {loading ? t("sending") : t("forgot.submit")}
        </SubmitButton>
      </form>

      <p className={authNoteClass}>
        <Link href="/auth/login">
          <ArrowLeft aria-hidden="true" className="inline size-4" />{" "}
          {t("forgot.backToSignIn")}
        </Link>
      </p>
    </div>
  );
}
