"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { paths } from "@thestariva/config";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@thestariva/ui";
import { type OTPFormData, otpFormSchema } from "@thestariva/validators";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { authClient } from "~/auth/client";
import { useRouter } from "~/i18n/navigation";
import { safeReturnPath } from "~/lib/return-url";

export function OTPForm({ ...props }: React.ComponentProps<typeof Card>) {
  const [loading, setLoading] = useState(false);
  const t = useTranslations("Auth");
  const [resending, setResending] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnPath = safeReturnPath(searchParams.get("next"));
  const [email, setEmail] = useState("");

  const form = useForm<OTPFormData>({
    resolver: zodResolver(otpFormSchema),
    defaultValues: {
      otp: "",
    },
  });

  useEffect(() => {
    const storedEmail = localStorage.getItem("otp_email");
    if (storedEmail) {
      setEmail(storedEmail);
    } else {
      router.push({
        pathname: paths.auth.login,
        query: { next: returnPath },
      });
    }
  }, [returnPath, router]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const onSubmit = useCallback(
    async (data: OTPFormData) => {
      setLoading(true);
      try {
        const { error } = await authClient.signIn.emailOtp({
          email,
          otp: data.otp,
          // The code creates the account when the address is new; the name is
          // only read at creation, an existing account keeps its own.
          name: email.split("@")[0] ?? email,
        });
        if (error) {
          toast.error(error.message || t("otp.invalidCode"));
          return;
        }
        toast.success(t("otp.codeVerified"));
        // Hard navigation: the client router cache holds the login redirect
        // prefetched while anonymous, so router.push never reaches the server.
        window.location.assign(returnPath);
      } catch (_error) {
        toast.error(t("otp.invalidCode"));
      } finally {
        setLoading(false);
      }
    },
    [email, returnPath, t],
  );

  useEffect(() => {
    const subscription = form.watch((value, { name }) => {
      if (name === "otp" && value.otp?.length === 6) {
        form.handleSubmit(onSubmit)();
      }
    });
    return () => subscription.unsubscribe();
  }, [form, onSubmit]);

  const handleResend = async () => {
    if (!email || countdown > 0) return;
    setResending(true);
    try {
      await authClient.emailOtp.sendVerificationOtp({
        email,
        type: "sign-in",
      });
      toast.success(t("otpSent"));
      setCountdown(60); // 60 second cooldown
    } catch (_error) {
      toast.error(t("otpSendFailed"));
    } finally {
      setResending(false);
    }
  };

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">{t("otp.title")}</CardTitle>
        <CardDescription>{t("otp.description", { email })}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="otp"
              render={({ field }) => (
                <FormItem>
                  <FormLabel htmlFor="otp" className="sr-only">
                    {t("otp.label")}
                  </FormLabel>
                  <FormControl>
                    <InputOTP maxLength={6} id="otp" {...field}>
                      <InputOTPGroup className="gap-2.5 *:data-[slot=input-otp-slot]:rounded-md *:data-[slot=input-otp-slot]:border">
                        <InputOTPSlot index={0} />
                        <InputOTPSlot index={1} />
                        <InputOTPSlot index={2} />
                        <InputOTPSlot index={3} />
                        <InputOTPSlot index={4} />
                        <InputOTPSlot index={5} />
                      </InputOTPGroup>
                    </InputOTP>
                  </FormControl>
                  <FormDescription className="text-center">
                    {t("otp.help")}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("otp.verifying") : t("otp.verify")}
            </Button>
            <FormDescription className="text-center">
              {t("otp.noCode")}{" "}
              <button
                type="button"
                onClick={handleResend}
                disabled={countdown > 0 || resending}
                className="text-primary underline-offset-4 hover:underline disabled:opacity-50 disabled:cursor-not-allowed disabled:no-underline"
              >
                {resending
                  ? t("otp.resending")
                  : countdown > 0
                    ? t("otp.resendIn", { seconds: countdown })
                    : t("otp.resend")}
              </button>
            </FormDescription>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
