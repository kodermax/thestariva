"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Button,
  Checkbox,
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  PasswordInput,
  toast,
} from "@thestariva/ui";
import { Alert, AlertDescription, AlertTitle } from "@thestariva/ui/reui/alert";
import {
  type ChangePasswordFormValues,
  changePasswordFormSchema,
  PASSWORD_MIN_LENGTH,
  type SetPasswordFormValues,
  setPasswordFormSchema,
} from "@thestariva/validators";
import { CircleAlert } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { authClient } from "~/auth/client";
import { setPasswordAction } from "~/lib/password-actions";

const changeDefaultValues: ChangePasswordFormValues = {
  currentPassword: "",
  newPassword: "",
  confirmPassword: "",
  revokeOtherSessions: true,
};

const setDefaultValues: SetPasswordFormValues = {
  newPassword: "",
  confirmPassword: "",
};

function ChangePasswordForm() {
  const t = useTranslations("Settings.passwordForm");
  const tc = useTranslations("Common");
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: changeDefaultValues,
  });

  async function onSubmit(values: ChangePasswordFormValues) {
    setServerError(null);

    // Better Auth resolves with `{ error }` instead of throwing.
    const { error } = await authClient.changePassword({
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
      revokeOtherSessions: values.revokeOtherSessions,
    });

    if (error) {
      setServerError(error.message || t("changeFailed"));
      return;
    }

    toast.success(t("changed"));
    form.reset(changeDefaultValues);
  }

  const { isSubmitting } = form.formState;

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
      >
        {serverError && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>{t("changeFailed")}</AlertTitle>
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="currentPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground font-medium">
                {t("currentPassword")}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  placeholder="••••••••"
                  autoComplete="current-password"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground font-medium">
                {tc("newPassword")}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  placeholder="••••••••"
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                {t("passwordHelp", { min: PASSWORD_MIN_LENGTH })}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground font-medium">
                {t("confirmNewPassword")}
              </FormLabel>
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
          name="revokeOtherSessions"
          render={({ field }) => (
            <FormItem className="flex flex-row items-start gap-3">
              <Checkbox
                id="revoke-other-sessions"
                checked={field.value}
                onCheckedChange={field.onChange}
                className="mt-0.5"
              />
              <div className="flex flex-col gap-1">
                <FormLabel
                  htmlFor="revoke-other-sessions"
                  className="text-foreground font-medium"
                >
                  {t("revokeOtherSessions")}
                </FormLabel>
                <FormDescription>
                  {t("revokeOtherSessionsDescription")}
                </FormDescription>
              </div>
            </FormItem>
          )}
        />

        <div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("changing") : t("change")}
          </Button>
        </div>
      </form>
    </Form>
  );
}

function CreatePasswordForm() {
  const t = useTranslations("Settings.passwordForm");
  const tc = useTranslations("Common");
  const [serverError, setServerError] = useState<string | null>(null);

  const form = useForm<SetPasswordFormValues>({
    resolver: zodResolver(setPasswordFormSchema),
    defaultValues: setDefaultValues,
  });

  async function onSubmit(values: SetPasswordFormValues) {
    setServerError(null);

    try {
      const result = await setPasswordAction(values);
      if (result.status === "error") {
        setServerError(t("createFailed"));
        return;
      }
    } catch {
      setServerError(t("createFailed"));
      return;
    }

    toast.success(t("created"));
    form.reset(setDefaultValues);
  }

  const { isSubmitting } = form.formState;

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="flex flex-col gap-6"
      >
        {serverError && (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>{t("createFailed")}</AlertTitle>
            <AlertDescription>{serverError}</AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="newPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground font-medium">
                {tc("newPassword")}
              </FormLabel>
              <FormControl>
                <PasswordInput
                  placeholder="••••••••"
                  autoComplete="new-password"
                  {...field}
                />
              </FormControl>
              <FormDescription>
                {t("passwordHelp", { min: PASSWORD_MIN_LENGTH })}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground font-medium">
                {t("confirmNewPassword")}
              </FormLabel>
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

        <div>
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? t("creating") : t("create")}
          </Button>
        </div>
      </form>
    </Form>
  );
}

export function PasswordForm({ hasPassword }: { hasPassword: boolean }) {
  return hasPassword ? <ChangePasswordForm /> : <CreatePasswordForm />;
}
