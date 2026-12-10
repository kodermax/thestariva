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
  PasswordInput,
} from "@thestariva/ui";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { authClient } from "~/auth/client";
import { Link, useRouter } from "~/i18n/navigation";

const createResetPasswordSchema = ({
  passwordMin,
  passwordsDoNotMatch,
}: {
  passwordMin: string;
  passwordsDoNotMatch: string;
}) =>
  z
    .object({
      password: z.string().min(8, passwordMin),
      confirmPassword: z.string(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: passwordsDoNotMatch,
      path: ["confirmPassword"],
    });

type ResetPasswordFormData = z.infer<
  ReturnType<typeof createResetPasswordSchema>
>;

export function ResetPasswordForm({
  ...props
}: React.ComponentProps<typeof Card>) {
  const [loading, setLoading] = useState(false);
  const t = useTranslations("Auth");
  const tc = useTranslations("Common");
  const tv = useTranslations("Validation");
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const form = useForm<ResetPasswordFormData>({
    resolver: zodResolver(
      createResetPasswordSchema({
        passwordMin: tv("passwordMin", { min: 8 }),
        passwordsDoNotMatch: tv("passwordsDoNotMatch"),
      }),
    ),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  const onSubmit = async (data: ResetPasswordFormData) => {
    if (!token) {
      toast.error(t("reset.invalidLink"));
      return;
    }

    setLoading(true);
    try {
      await authClient.resetPassword({
        newPassword: data.password,
        token,
      });
      toast.success(t("reset.passwordReset"));
      router.push(paths.auth.login);
    } catch (_error) {
      toast.error(t("reset.resetFailed"));
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <Card {...props}>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            {t("reset.invalidLinkTitle")}
          </CardTitle>
          <CardDescription>{t("reset.invalidLinkDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            render={<Link href={paths.auth.forgotPassword} />}
            className="w-full"
          >
            {t("reset.requestNewLink")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">{t("reset.title")}</CardTitle>
        <CardDescription>{t("reset.description")}</CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("newPassword")}</FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder="••••••••"
                      autoComplete="new-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{tc("confirmPassword")}</FormLabel>
                  <FormControl>
                    <PasswordInput
                      placeholder="••••••••"
                      autoComplete="new-password"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("reset.resetting") : t("reset.submit")}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
