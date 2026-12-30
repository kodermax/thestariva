"use client";

import { InputOTP, InputOTPGroup, InputOTPSlot } from "@thestariva/ui";
import { MailCheck } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { AuthLoading } from "~/app/studio-loading";
import { authClient } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";
import { isSpentCode, isTooManyAttempts } from "~/lib/auth-errors";
import { safeReturnPath, withRedeemFragment } from "~/lib/return-url";
import {
  authHeadingClass,
  authNoteClass,
  authPanelClass,
  authSubClass,
  authTitleClass,
  FormError,
  SubmitButton,
} from "./shared";

const OTP_SLOTS = ["a", "b", "c", "d", "e", "f"] as const;
const OTP_LENGTH = OTP_SLOTS.length;

export function OTPForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnPath = safeReturnPath(searchParams.get("next"));

  const [email, setEmail] = useState<string>();
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [formError, setFormError] = useState<string>();

  useEffect(() => {
    const stored = localStorage.getItem("studio_otp_email");
    if (stored) {
      setEmail(stored);
    } else {
      router.replace({
        pathname: "/auth/login",
        query: { next: returnPath },
      });
    }
  }, [returnPath, router]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  // Checking and resending never overlap: a late answer from one must not
  // overwrite what the other just set, such as a fresh resend countdown.
  async function verify(code: string) {
    if (!email || loading || resending) return;
    setFormError(undefined);
    setLoading(true);
    try {
      const { error } = await authClient.signIn.emailOtp({
        email,
        otp: code,
        // The code creates the account when the address is new; the name is
        // only read at creation, an existing account keeps its own.
        name: email.split("@")[0] ?? "maker",
      });
      if (error) {
        // After three wrong guesses the code is spent; only a new one helps.
        if (isTooManyAttempts(error)) setFormError(t("tooManyAttempts"));
        else if (isSpentCode(error)) {
          setFormError(t("otp.codeNoLongerValid"));
          setCountdown(0);
        } else setFormError(t("otp.invalidCode"));
        setOtp("");
        return;
      }
      localStorage.removeItem("studio_otp_email");
      router.push(withRedeemFragment(returnPath));
    } catch {
      setFormError(t("otp.invalidCode"));
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!email || countdown > 0 || resending || loading) return;
    setResending(true);
    setFormError(undefined);
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "sign-in",
      });
      if (error) {
        setFormError(
          t(isTooManyAttempts(error) ? "tooManyAttempts" : "otpSendFailed"),
        );
        return;
      }
      setCountdown(60);
    } catch {
      setFormError(t("otpSendFailed"));
    } finally {
      setResending(false);
    }
  }

  if (!email) return <AuthLoading />;

  return (
    <div className={authPanelClass} data-studio-reveal="">
      <div className={authHeadingClass}>
        <div className="grid size-14 place-items-center rounded-full bg-clay text-primary [&_svg]:size-6">
          <MailCheck aria-hidden="true" />
        </div>
        <h1 className={authTitleClass}>{t("otp.title")}</h1>
        <p className={authSubClass}>{t("otp.subtitle", { email })}</p>
      </div>

      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void verify(otp);
        }}
      >
        {formError && <FormError>{formError}</FormError>}
        <InputOTP
          containerClassName="w-full min-w-0"
          maxLength={OTP_LENGTH}
          value={otp}
          onChange={(value) => {
            setOtp(value);
            if (value.length === OTP_LENGTH) void verify(value);
          }}
          inputMode="numeric"
          autoComplete="one-time-code"
          aria-label={t("otp.label")}
        >
          <InputOTPGroup className="grid w-full grid-cols-6 gap-1.5 sm:gap-3">
            {OTP_SLOTS.map((slot, index) => (
              <InputOTPSlot
                key={slot}
                index={index}
                className="h-14 w-full rounded-xl border border-foreground/30 bg-white text-xl font-semibold tabular-nums first:rounded-xl last:rounded-xl data-[active=true]:border-ring data-[active=true]:bg-clay data-[active=true]:ring-ring/20"
              />
            ))}
          </InputOTPGroup>
        </InputOTP>
        <SubmitButton loading={loading}>
          {loading ? t("otp.verifying") : t("otp.verify")}
        </SubmitButton>
      </form>

      <p className={authNoteClass}>
        {t("otp.noCode")}{" "}
        <button
          type="button"
          onClick={resend}
          disabled={countdown > 0 || resending || loading}
        >
          {resending
            ? t("otp.resending")
            : countdown > 0
              ? t("otp.resendIn", { seconds: countdown })
              : t("otp.resend")}
        </button>
      </p>
      <p className={authNoteClass}>
        <Link
          href={{
            pathname: "/auth/login",
            query: { next: returnPath },
          }}
        >
          {t("otp.differentEmail")}
        </Link>
      </p>
    </div>
  );
}
