"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Button,
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  toast,
} from "@thestariva/ui";
import {
  type AccountFormValues,
  createAccountFormSchema,
} from "@thestariva/validators";
import { useTranslations } from "next-intl";
import { useForm } from "react-hook-form";

import { orpc } from "~/orpc/react";

const languageValues = ["en", "fr", "es", "ru", "de"] as const;

const normalizeLanguage = (language?: string | null) =>
  languageValues.find((option) => option === language);

export function AccountForm({
  initialData,
}: {
  initialData?: Partial<AccountFormValues>;
}) {
  const t = useTranslations("Settings.accountForm");
  const tv = useTranslations("Validation");
  const queryClient = useQueryClient();

  const form = useForm<AccountFormValues>({
    resolver: zodResolver(
      createAccountFormSchema({
        nameMin: tv("nameMin"),
        nameMax: tv("nameMax"),
        languageRequired: tv("languageRequired"),
      }),
    ),
    defaultValues: initialData
      ? {
          ...initialData,
          language: normalizeLanguage(initialData.language),
        }
      : {
          name: "",
        },
  });

  const updateAccount = useMutation({
    ...orpc.user.updateAccount.mutationOptions(),
    onSuccess: async () => {
      toast.success(t("updated"));
      await queryClient.invalidateQueries({
        queryKey: orpc.user.key(),
      });
    },
    onError: (err: Error) => {
      toast.error(err.message || t("updateFailed"));
    },
  });

  function onSubmit(data: AccountFormValues) {
    updateAccount.mutate(data);
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
        {/* Name Field */}
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground font-medium">
                {t("name")}
              </FormLabel>
              <Input placeholder={t("namePlaceholder")} {...field} />
              <p className="text-sm text-amber-700/70">
                {t("nameDescription")}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Language Field */}
        <FormField
          control={form.control}
          name="language"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-foreground font-medium">
                {t("language")}
              </FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("languagePlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {languageValues.map((language) => (
                    <SelectItem key={language} value={language}>
                      {t(`languages.${language}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-amber-700/70">
                {t("languageDescription")}
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button
          type="submit"
          className="bg-foreground text-background hover:bg-foreground/90"
          disabled={updateAccount.isPending}
        >
          {updateAccount.isPending ? t("updating") : t("update")}
        </Button>
      </form>
    </Form>
  );
}
