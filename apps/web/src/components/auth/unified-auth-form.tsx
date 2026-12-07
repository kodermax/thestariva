"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "~/auth/client";
import { localizedPath } from "~/i18n/metadata";
import { Link, useRouter } from "~/i18n/navigation";
import { safeReturnPath } from "~/lib/return-url";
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
  GoogleButton,
  PasswordInput,
  SubmitButton,
} from "./shared";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UnifiedAuthForm({ mode }: { mode: "signin" | "signup" }) {
  const t = useTranslations("Auth");
  const locale = useLocale();
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnPath = safeReturnPath(searchParams.get("next"));

  const [method, setMethod] = useState<"code" | "password">("code");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string>();
  const [emailError, setEmailError] = useState<string>();
  const [passwordError, setPasswordError] = useState<string>();

  function validateEmail(): boolean {
    if (!EMAIL_PATTERN.test(email.trim())) {
      setEmailError(t("invalidEmail"));
      return false;
    }
    setEmailError(undefined);
    return true;
  }

  function validatePassword(): boolean {
    if (password.length < 8) {
      setPasswordError(t("passwordTooShort"));
      return false;
    }
    setPasswordError(undefined);
    return true;
  }

  async function submitCode(event: React.FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    if (!validateEmail()) return;
    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: email.trim(),
        type: "sign-in",
      });
      if (error) {
        setFormError(t("otpSendFailed"));
        return;
      }
      localStorage.setItem("studio_otp_email", email.trim());
      router.push({
        pathname: "/auth/otp",
        query: { next: returnPath },
      });
    } catch {
      setFormError(t("genericError"));
    } finally {
      setLoading(false);
    }
  }

  async function submitPassword(event: React.FormEvent) {
    event.preventDefault();
    setFormError(undefined);
    if (!validateEmail() || !validatePassword()) return;
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await authClient.signUp.email({
          email: email.trim(),
          password,
          name: email.trim().split("@")[0] ?? "maker",
        });
        if (error) {
          setFormError(
            error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL"
              ? t("userExists")
              : t("genericError"),
          );
          return;
        }
      } else {
        const { error } = await authClient.signIn.email({
          email: email.trim(),
          password,
        });
        if (error) {
          setFormError(t("invalidCredentials"));
          return;
        }
      }
      router.push(returnPath);
    } catch {
      setFormError(t("genericError"));
    } finally {
      setLoading(false);
    }
  }

  async function signInWithGoogle() {
    setFormError(undefined);
    setGoogleLoading(true);
    try {
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL: localizedPath(locale, returnPath),
      });
      if (error) {
        setFormError(t("genericError"));
        setGoogleLoading(false);
      }
    } catch {
      setFormError(t("genericError"));
      setGoogleLoading(false);
    }
  }

  return (
    <div className={authPanelClass} data-studio-reveal="">
      <div className={authHeadingClass}>
        <h1 className={authTitleClass}>
          {mode === "signup" ? t("signUpTitle") : t("signInTitle")}
        </h1>
        <p className={authSubClass}>
          {mode === "signup" ? t("signUpSubtitle") : t("signInSubtitle")}
        </p>
      </div>

      <GoogleButton loading={googleLoading} onClick={signInWithGoogle} />

      <div className="flex items-center gap-[0.9rem] text-[0.72rem] font-semibold uppercase tracking-[0.08em] text-muted-foreground before:flex-1 before:border-t before:content-[''] after:flex-1 after:border-t after:content-['']">
        {t("orUseEmail")}
      </div>

      <fieldset className="grid grid-cols-2 gap-[0.18rem] rounded-full border border-border bg-muted p-1">
        <legend className="sr-only">{t("orUseEmail")}</legend>
        <button
          type="button"
          className="min-h-[2.4rem] rounded-full text-[0.8rem] font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background"
          aria-pressed={method === "code"}
          onClick={() => setMethod("code")}
        >
          {t("methodCode")}
        </button>
        <button
          type="button"
          className="min-h-[2.4rem] rounded-full text-[0.8rem] font-semibold text-muted-foreground transition-colors duration-150 hover:text-foreground aria-pressed:bg-foreground aria-pressed:text-background"
          aria-pressed={method === "password"}
          onClick={() => setMethod("password")}
        >
          {t("methodPassword")}
        </button>
      </fieldset>

      {method === "code" ? (
        <form className="grid gap-4" onSubmit={submitCode} noValidate>
          {formError && <FormError>{formError}</FormError>}
          <div className={authFieldClass}>
            <label className={authFieldLabelClass} htmlFor="auth-email">
              {t("email")}
            </label>
            <input
              id="auth-email"
              className={authInputClass}
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              placeholder={t("emailPlaceholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={!!emailError}
            />
            <FieldError>{emailError}</FieldError>
          </div>
          <SubmitButton loading={loading}>
            {loading ? t("sending") : t("sendCode")}
          </SubmitButton>
        </form>
      ) : (
        <form className="grid gap-4" onSubmit={submitPassword} noValidate>
          {formError && <FormError>{formError}</FormError>}
          <div className={authFieldClass}>
            <label
              className={authFieldLabelClass}
              htmlFor="auth-email-password"
            >
              {t("email")}
            </label>
            <input
              id="auth-email-password"
              className={authInputClass}
              type="email"
              inputMode="email"
              autoComplete="email"
              spellCheck={false}
              placeholder={t("emailPlaceholder")}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-invalid={!!emailError}
            />
            <FieldError>{emailError}</FieldError>
          </div>
          <div className={authFieldClass}>
            <label className={authFieldLabelClass} htmlFor="auth-password">
              {t("password")}
              {mode === "signin" && (
                <Link
                  className="text-[0.75rem] font-medium text-muted-foreground hover:text-primary hover:underline hover:underline-offset-[0.3em]"
                  href="/auth/forgot-password"
                >
                  {t("forgotPassword")}
                </Link>
              )}
            </label>
            <PasswordInput
              id="auth-password"
              value={password}
              onChange={setPassword}
              autoComplete={
                mode === "signup" ? "new-password" : "current-password"
              }
              invalid={!!passwordError}
            />
            {passwordError ? (
              <FieldError>{passwordError}</FieldError>
            ) : mode === "signup" ? (
              <p className="text-xs text-muted-foreground">
                {t("passwordHint")}
              </p>
            ) : null}
          </div>
          <SubmitButton loading={loading}>
            {loading
              ? mode === "signup"
                ? t("creatingAccount")
                : t("signingIn")
              : mode === "signup"
                ? t("createAccount")
                : t("signIn")}
          </SubmitButton>
        </form>
      )}

      <p className={authNoteClass}>
        {mode === "signup" ? (
          <>
            {t("haveAccount")}{" "}
            <Link
              href={{
                pathname: "/auth/login",
                query: { next: returnPath },
              }}
            >
              {t("signInLink")}
            </Link>
          </>
        ) : (
          <>
            {t("noAccount")}{" "}
            <Link
              href={{
                pathname: "/auth/signup",
                query: { next: returnPath },
              }}
            >
              {t("signUpLink")}
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
