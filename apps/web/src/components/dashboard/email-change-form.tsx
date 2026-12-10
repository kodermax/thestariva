"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "~/auth/client";
import {
  authFieldClass,
  authFieldLabelClass,
  authInputClass,
  FieldError,
  FormError,
  FormSuccess,
  SubmitButton,
} from "~/components/auth/shared";
import { useRouter } from "~/i18n/navigation";
import { SettingsCard } from "./settings-shell";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const OTP_PATTERN = /^\d{6}$/;

type Step = "details" | "currentCode" | "newCode" | "success";
type ErrorKey = "invalidEmail" | "sameEmail" | "invalidCode" | "generic";

function isOtpError(error: unknown) {
  const code = (error as { code?: unknown } | null)?.code;
  return (
    code === "OTP_EXPIRED" ||
    code === "INVALID_OTP" ||
    code === "TOO_MANY_ATTEMPTS"
  );
}

function CodeInput({
  id,
  label,
  value,
  onChange,
  error,
  errorText,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: ErrorKey;
  errorText?: string;
}) {
  return (
    <div className={authFieldClass}>
      <label className={authFieldLabelClass} htmlFor={id}>
        {label}
      </label>
      <input
        id={id}
        className={`${authInputClass} tracking-[0.35em]`}
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        maxLength={6}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-error` : undefined}
        required
      />
      {error ? (
        <FieldError id={`${id}-error`} role="alert">
          {errorText}
        </FieldError>
      ) : null}
    </div>
  );
}

export function EmailChangeForm({ currentEmail }: { currentEmail: string }) {
  const t = useTranslations("Dashboard.settings.email");
  const router = useRouter();
  const [step, setStep] = useState<Step>("details");
  const [activeEmail, setActiveEmail] = useState(currentEmail);
  const [newEmail, setNewEmail] = useState("");
  const [currentCode, setCurrentCode] = useState("");
  const [newCode, setNewCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<ErrorKey>();
  const [emailError, setEmailError] = useState<ErrorKey>();
  const [codeError, setCodeError] = useState<ErrorKey>();

  function resetErrors() {
    setFormError(undefined);
    setEmailError(undefined);
    setCodeError(undefined);
  }

  function startOver() {
    resetErrors();
    setNewEmail("");
    setCurrentCode("");
    setNewCode("");
    setStep("details");
  }

  async function submitDetails(event: React.FormEvent) {
    event.preventDefault();
    resetErrors();
    const normalizedEmail = newEmail.trim().toLowerCase();
    if (!EMAIL_PATTERN.test(normalizedEmail)) {
      setEmailError("invalidEmail");
      return;
    }
    if (normalizedEmail === activeEmail.toLowerCase()) {
      setEmailError("sameEmail");
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: activeEmail,
        type: "email-verification",
      });
      if (error) {
        setFormError("generic");
        return;
      }
      setNewEmail(normalizedEmail);
      setStep("currentCode");
    } catch {
      setFormError("generic");
    } finally {
      setLoading(false);
    }
  }

  async function submitCurrentCode(event: React.FormEvent) {
    event.preventDefault();
    resetErrors();
    if (!OTP_PATTERN.test(currentCode.trim())) {
      setCodeError("invalidCode");
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.requestEmailChange({
        newEmail,
        otp: currentCode.trim(),
      });
      if (error) {
        if (isOtpError(error)) setCodeError("invalidCode");
        else setFormError("generic");
        return;
      }
      setStep("newCode");
    } catch {
      setFormError("generic");
    } finally {
      setLoading(false);
    }
  }

  async function submitNewCode(event: React.FormEvent) {
    event.preventDefault();
    resetErrors();
    if (!OTP_PATTERN.test(newCode.trim())) {
      setCodeError("invalidCode");
      return;
    }

    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.changeEmail({
        newEmail,
        otp: newCode.trim(),
      });
      if (error) {
        if (isOtpError(error)) setCodeError("invalidCode");
        else setFormError("generic");
        return;
      }
      setActiveEmail(newEmail);
      setStep("success");
      router.refresh();
    } catch {
      setFormError("generic");
    } finally {
      setLoading(false);
    }
  }

  const secondaryButton = (
    <button
      type="button"
      className="studio-button studio-outline"
      onClick={startOver}
      disabled={loading}
    >
      {t("startOver")}
    </button>
  );

  return (
    <SettingsCard title={t("title")} description={t("description")}>
      <div className="grid gap-5">
        <div className="grid gap-1 border-t border-border pt-4">
          <span className="text-[0.78rem] font-semibold text-muted-foreground">
            {t("currentEmail")}
          </span>
          <span className="break-all text-[0.95rem] font-medium">
            {activeEmail}
          </span>
        </div>

        {formError ? <FormError>{t(`errors.${formError}`)}</FormError> : null}

        {step === "details" ? (
          <form className="grid gap-5" onSubmit={submitDetails} noValidate>
            <div className={authFieldClass}>
              <label className={authFieldLabelClass} htmlFor="new-email">
                {t("newEmail")}
              </label>
              <input
                id="new-email"
                className={authInputClass}
                type="email"
                inputMode="email"
                autoComplete="email"
                spellCheck={false}
                value={newEmail}
                onChange={(event) => setNewEmail(event.target.value)}
                aria-invalid={!!emailError}
                aria-describedby={emailError ? "new-email-error" : undefined}
                required
              />
              {emailError ? (
                <FieldError id="new-email-error" role="alert">
                  {t(`errors.${emailError}`)}
                </FieldError>
              ) : null}
            </div>
            <p className="text-[0.82rem] leading-[1.55] text-muted-foreground">
              {t("stepOneHelp")}
            </p>
            <div>
              <SubmitButton loading={loading}>
                {loading ? t("sending") : t("sendCurrentCode")}
              </SubmitButton>
            </div>
          </form>
        ) : null}

        {step === "currentCode" ? (
          <form className="grid gap-5" onSubmit={submitCurrentCode} noValidate>
            <p
              className="rounded-[0.55rem] border border-primary/30 bg-primary/8 px-[0.95rem] py-3 text-[0.85rem] leading-normal text-primary"
              role="status"
            >
              {t("currentCodeSent", { email: activeEmail })}
            </p>
            <CodeInput
              id="current-email-code"
              label={t("currentCode")}
              value={currentCode}
              onChange={setCurrentCode}
              error={codeError}
              errorText={codeError ? t(`errors.${codeError}`) : undefined}
            />
            <div className="flex flex-wrap gap-3">
              <SubmitButton loading={loading}>
                {loading ? t("verifying") : t("verifyCurrent")}
              </SubmitButton>
              {secondaryButton}
            </div>
          </form>
        ) : null}

        {step === "newCode" ? (
          <form className="grid gap-5" onSubmit={submitNewCode} noValidate>
            <p
              className="rounded-[0.55rem] border border-primary/30 bg-primary/8 px-[0.95rem] py-3 text-[0.85rem] leading-normal text-primary"
              role="status"
            >
              {t("newCodeSent", { email: newEmail })}
            </p>
            {/* Better Auth answers "ok" for a taken address too, on purpose:
                it must not reveal who has an account. So no mail arrives. */}
            <p className="text-[0.82rem] leading-[1.55] text-muted-foreground">
              {t("newCodeHelp")}
            </p>
            <CodeInput
              id="new-email-code"
              label={t("newCode")}
              value={newCode}
              onChange={setNewCode}
              error={codeError}
              errorText={codeError ? t(`errors.${codeError}`) : undefined}
            />
            <div className="flex flex-wrap gap-3">
              <SubmitButton loading={loading}>
                {loading ? t("changing") : t("confirmChange")}
              </SubmitButton>
              {secondaryButton}
            </div>
          </form>
        ) : null}

        {step === "success" ? (
          <div className="grid gap-4">
            <FormSuccess>{t("success", { email: newEmail })}</FormSuccess>
            <div>
              <button
                type="button"
                className="studio-button studio-outline"
                onClick={startOver}
              >
                {t("changeAnother")}
              </button>
            </div>
          </div>
        ) : null}
      </div>
    </SettingsCard>
  );
}
