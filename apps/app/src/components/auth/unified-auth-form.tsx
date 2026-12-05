"use client";

import { paths } from "@acme/config";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  PasswordInput,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@acme/ui";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { authClient } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";

const createEmailPasswordSchema = (emailInvalid: string, passwordMin: string) =>
  z.object({
    email: z.email(emailInvalid),
    password: z.string().min(8, passwordMin),
  });

const createEmailOtpSchema = (emailInvalid: string) =>
  z.object({
    email: z.email(emailInvalid),
  });

type EmailPasswordData = z.infer<ReturnType<typeof createEmailPasswordSchema>>;
type EmailOtpData = z.infer<ReturnType<typeof createEmailOtpSchema>>;

export function UnifiedAuthForm({
  mode = "signin",
  ...props
}: React.ComponentProps<typeof Card> & {
  mode?: "signin" | "signup";
}) {
  const [loading, setLoading] = useState(false);
  const t = useTranslations("Auth");
  const tc = useTranslations("Common");
  const tv = useTranslations("Validation");
  const router = useRouter();

  const passwordForm = useForm<EmailPasswordData>({
    resolver: zodResolver(
      createEmailPasswordSchema(
        tv("emailInvalid"),
        tv("passwordMin", { min: 8 }),
      ),
    ),
    defaultValues: { email: "", password: "" },
  });

  const otpForm = useForm<EmailOtpData>({
    resolver: zodResolver(createEmailOtpSchema(tv("emailInvalid"))),
    defaultValues: { email: "" },
  });

  const onPasswordSubmit = async (data: EmailPasswordData) => {
    setLoading(true);
    try {
      if (mode === "signup") {
        const { error } = await authClient.signUp.email({
          email: data.email,
          password: data.password,
          name: data.email.split("@")[0] ?? tc("userFallback"),
        });
        if (error) {
          if (error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
            toast.error(t("userExists"));
          } else {
            toast.error(error.message || t("signUpFailed"));
          }
          return;
        }
        toast.success(t("accountCreated"));
      } else {
        const { error } = await authClient.signIn.email({
          email: data.email,
          password: data.password,
        });
        if (error) {
          toast.error(error.message || t("invalidCredentials"));
          return;
        }
        toast.success(t("signedIn"));
      }
      router.push(paths.dashboard.root);
    } catch (_error) {
      toast.error(
        mode === "signup" ? t("signUpFailed") : t("invalidCredentials"),
      );
    } finally {
      setLoading(false);
    }
  };

  const onOtpSubmit = async (data: EmailOtpData) => {
    setLoading(true);
    try {
      const { error } = await authClient.emailOtp.sendVerificationOtp({
        email: data.email,
        type: "sign-in",
      });
      if (error) {
        toast.error(error.message || t("otpSendFailed"));
        return;
      }
      localStorage.setItem("otp_email", data.email);
      toast.success(t("otpSent"));
      router.push(paths.auth.otp);
    } catch (_error) {
      toast.error(t("otpSendFailed"));
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = () => {
    authClient.signIn.social({ provider: "google" });
  };

  const handleAppleSignIn = () => {
    authClient.signIn.social({ provider: "apple" });
  };

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">
          {mode === "signup" ? t("createAccount") : t("welcomeBack")}
        </CardTitle>
        <CardDescription>
          {mode === "signup" ? t("signUpDescription") : t("signInDescription")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <Button
            variant="outline"
            className="w-full"
            onClick={handleGoogleSignIn}
          >
            <svg
              className="mr-2 h-4 w-4"
              viewBox="0 0 24 24"
              aria-label="Google logo"
            >
              <title>Google logo</title>
              <path
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                fill="#4285F4"
              />
              <path
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                fill="#34A853"
              />
              <path
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                fill="#FBBC05"
              />
              <path
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                fill="#EA4335"
              />
            </svg>
            {t("continueWithGoogle")}
          </Button>

          <Button
            variant="outline"
            className="w-full"
            onClick={handleAppleSignIn}
          >
            <svg
              className="mr-2 h-4 w-4"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-label="Apple logo"
            >
              <title>Apple logo</title>
              <path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701" />
            </svg>
            {t("continueWithApple")}
          </Button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full border-t" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground">
                {t("or")}
              </span>
            </div>
          </div>

          <Tabs defaultValue="password" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="password">{t("passwordTab")}</TabsTrigger>
              <TabsTrigger value="otp">{t("otpTab")}</TabsTrigger>
            </TabsList>

            <TabsContent value="password" className="space-y-4">
              <Form {...passwordForm}>
                <form
                  onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={passwordForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{tc("email")}</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="m@example.com"
                            autoComplete="email"
                            spellCheck={false}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={passwordForm.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{t("passwordTab")}</FormLabel>
                        <FormControl>
                          <PasswordInput
                            placeholder="••••••••"
                            autoComplete={
                              mode === "signup"
                                ? "new-password"
                                : "current-password"
                            }
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  {mode === "signin" && (
                    <div className="text-right">
                      <Link
                        href={paths.auth.forgotPassword}
                        className="text-sm text-primary underline-offset-4 hover:underline"
                      >
                        {t("forgotPassword")}
                      </Link>
                    </div>
                  )}
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading
                      ? mode === "signup"
                        ? t("creatingAccount")
                        : t("signingIn")
                      : mode === "signup"
                        ? t("createAccount")
                        : t("signIn")}
                  </Button>
                </form>
              </Form>
            </TabsContent>

            <TabsContent value="otp" className="space-y-4">
              <Form {...otpForm}>
                <form
                  onSubmit={otpForm.handleSubmit(onOtpSubmit)}
                  className="space-y-4"
                >
                  <FormField
                    control={otpForm.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>{tc("email")}</FormLabel>
                        <FormControl>
                          <Input
                            type="email"
                            placeholder="m@example.com"
                            autoComplete="email"
                            spellCheck={false}
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? t("sendingCode") : t("sendCode")}
                  </Button>
                </form>
              </Form>
            </TabsContent>
          </Tabs>

          <div className="text-center text-sm">
            {mode === "signup" ? (
              <>
                {t("haveAccount")}{" "}
                <Link
                  href={paths.auth.login}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {t("signIn")}
                </Link>
              </>
            ) : (
              <>
                {t("noAccount")}{" "}
                <Link
                  href={paths.auth.signup}
                  className="text-primary underline-offset-4 hover:underline"
                >
                  {t("signUp")}
                </Link>
              </>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
