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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  PasswordInput,
} from "@thestariva/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { authClient } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";

type SignInFormData = {
  email: string;
  password: string;
};

export function EmailPasswordForm({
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

  const signInSchema = z.object({
    email: z.string().email(tv("emailInvalid")),
    password: z.string().min(8, tv("passwordMin", { min: 8 })),
  });

  const form = useForm<SignInFormData>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (data: SignInFormData) => {
    setLoading(true);
    try {
      if (mode === "signup") {
        await authClient.signUp.email({
          email: data.email,
          password: data.password,
          name: data.email.split("@")[0] ?? tc("userFallback"),
        });
        toast.success(t("accountCreated"));
      } else {
        await authClient.signIn.email({
          email: data.email,
          password: data.password,
        });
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

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">
          {mode === "signup" ? t("createAccount") : t("welcomeBack")}
        </CardTitle>
        <CardDescription>
          {mode === "signup"
            ? t("emailPasswordSignUpDescription")
            : t("emailPasswordSignInDescription")}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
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
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("password")}</FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder="••••••••"
                      autoComplete={
                        mode === "signup" ? "new-password" : "current-password"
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
      </CardContent>
    </Card>
  );
}
