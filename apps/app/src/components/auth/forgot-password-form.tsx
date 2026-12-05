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
} from "@thestariva/ui";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { authClient } from "~/auth/client";
import { Link } from "~/i18n/navigation";

const createForgotPasswordSchema = (emailInvalid: string) =>
  z.object({
    email: z.email(emailInvalid),
  });

type ForgotPasswordFormData = z.infer<
  ReturnType<typeof createForgotPasswordSchema>
>;

export function ForgotPasswordForm({
  ...props
}: React.ComponentProps<typeof Card>) {
  const [loading, setLoading] = useState(false);
  const t = useTranslations("Auth");
  const tc = useTranslations("Common");
  const tv = useTranslations("Validation");
  const [sent, setSent] = useState(false);

  const form = useForm<ForgotPasswordFormData>({
    resolver: zodResolver(createForgotPasswordSchema(tv("emailInvalid"))),
    defaultValues: {
      email: "",
    },
  });

  const onSubmit = async (data: ForgotPasswordFormData) => {
    setLoading(true);
    try {
      await authClient.requestPasswordReset({
        email: data.email,
        redirectTo: paths.auth.resetPassword,
      });
      setSent(true);
      toast.success(t("forgot.linkSent"));
    } catch (_error) {
      toast.error(t("forgot.linkSendFailed"));
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <Card {...props}>
        <CardHeader className="text-center">
          <CardTitle className="text-xl">
            {t("forgot.checkEmailTitle")}
          </CardTitle>
          <CardDescription>{t("forgot.checkEmailDescription")}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground text-center">
              {t("forgot.checkEmailInstructions")}
            </p>
            <Button
              render={<Link href={paths.auth.login} />}
              className="w-full"
              variant="outline"
            >
              {t("forgot.backToLogin")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card {...props}>
      <CardHeader className="text-center">
        <CardTitle className="text-xl">{t("forgot.title")}</CardTitle>
        <CardDescription>{t("forgot.description")}</CardDescription>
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
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("forgot.sending") : t("forgot.sendLink")}
            </Button>
            <Button
              render={<Link href={paths.auth.login} />}
              className="w-full"
              variant="outline"
            >
              {t("forgot.backToLogin")}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
