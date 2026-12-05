"use client";

import { InputOTP, InputOTPGroup, InputOTPSlot } from "@thestariva/ui";
import { MailCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { authClient } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";
import { FormError, SubmitButton } from "./shared";

const OTP_SLOTS = ["a", "b", "c", "d", "e", "f"] as const;
const OTP_LENGTH = OTP_SLOTS.length;

export function OTPForm() {
  const t = useTranslations("Auth");
  const router = useRouter();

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
      router.replace("/auth/login");
    }
  }, [router]);

  useEffect(() => {
    if (countdown <= 0) return;
    const timer = setTimeout(() => setCountdown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  async function verify(code: string) {
    if (!email || loading) return;
    setFormError(undefined);
    setLoading(true);
    try {
      const { error } = await authClient.signIn.emailOtp({
        email,
        otp: code,
      });
      if (error) {
        setFormError(t("otp.invalidCode"));
        setOtp("");
        return;
      }
      localStorage.removeItem("studio_otp_email");
      router.push("/dashboard");
    } catch {
      setFormError(t("otp.invalidCode"));
    } finally {
      setLoading(false);
    }
  }

  async function resend() {
    if (!email || countdown > 0 || resending) return;
    setResending(true);
    setFormError(undefined);
    try {
      await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "sign-in",
      });
      setCountdown(60);
    } catch {
      setFormError(t("otpSendFailed"));
    } finally {
      setResending(false);
    }
  }

  if (!email) return null;

  return (
    <div className="studio-auth-panel" data-studio-reveal="">
      <div className="studio-auth-heading">
        <div className="studio-auth-icon">
          <MailCheck aria-hidden="true" />
        </div>
        <h1 className="studio-destination-subtitle">{t("otp.title")}</h1>
        <p className="studio-auth-sub">{t("otp.subtitle", { email })}</p>
      </div>

      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void verify(otp);
        }}
      >
        {formError && <FormError>{formError}</FormError>}
        <div className="studio-otp">
          <InputOTP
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
            <InputOTPGroup>
              {OTP_SLOTS.map((slot, index) => (
                <InputOTPSlot key={slot} index={index} />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
        <SubmitButton loading={loading}>
          {loading ? t("otp.verifying") : t("otp.verify")}
        </SubmitButton>
      </form>

      <p className="studio-auth-note">
        {t("otp.noCode")}{" "}
        <button
          type="button"
          onClick={resend}
          disabled={countdown > 0 || resending}
        >
          {resending
            ? t("otp.resending")
            : countdown > 0
              ? t("otp.resendIn", { seconds: countdown })
              : t("otp.resend")}
        </button>
      </p>
      <p className="studio-auth-note">
        <Link href="/auth/login">{t("otp.differentEmail")}</Link>
      </p>
    </div>
  );
}
