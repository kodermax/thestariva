"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import {
  authFieldClass,
  authFieldLabelClass,
  authInputClass,
  FieldError,
  FormError,
  FormSuccess,
  SubmitButton,
} from "~/components/auth/shared";
import {
  type AccountSettingsState,
  updateAccountSettingsAction,
} from "~/lib/account-settings-actions";
import { SettingsCard } from "./settings-shell";

const initialState: AccountSettingsState = { status: "idle" };

export function AccountSettingsForm({
  initialName,
  initialLanguage,
}: {
  initialName: string;
  initialLanguage: "en" | "fr" | "es" | "ru" | "de";
}) {
  const t = useTranslations("Dashboard.settings.account");
  const [state, formAction, pending] = useActionState(
    updateAccountSettingsAction,
    initialState,
  );
  const validation = state.status === "error" && state.reason === "validation";
  const nameInvalid = validation && state.fields?.name;
  const languageInvalid = validation && state.fields?.language;

  return (
    <SettingsCard title={t("title")} description={t("description")}>
      <form className="grid gap-5" action={formAction} noValidate>
        {state.status === "error" && state.reason !== "validation" ? (
          <FormError>{t(`errors.${state.reason}`)}</FormError>
        ) : null}
        {state.status === "success" ? (
          <FormSuccess>{t("success")}</FormSuccess>
        ) : null}

        <div className={authFieldClass}>
          <label className={authFieldLabelClass} htmlFor="settings-name">
            {t("name")}
          </label>
          <input
            id="settings-name"
            name="name"
            className={authInputClass}
            type="text"
            autoComplete="name"
            defaultValue={initialName}
            aria-invalid={nameInvalid}
            aria-describedby={nameInvalid ? "settings-name-error" : undefined}
            required
          />
          {nameInvalid ? (
            <FieldError id="settings-name-error" role="alert">
              {t("errors.name")}
            </FieldError>
          ) : null}
          <p className="text-[0.78rem] leading-[1.4] text-muted-foreground">
            {t("nameHelp")}
          </p>
        </div>

        <div className={authFieldClass}>
          <label className={authFieldLabelClass} htmlFor="settings-language">
            {t("language")}
          </label>
          <select
            id="settings-language"
            name="language"
            className={authInputClass}
            defaultValue={initialLanguage}
            aria-invalid={languageInvalid}
            aria-describedby={
              languageInvalid ? "settings-language-error" : undefined
            }
            required
          >
            <option value="en">{t("languages.en")}</option>
            <option value="fr">{t("languages.fr")}</option>
            <option value="es">{t("languages.es")}</option>
            <option value="ru">{t("languages.ru")}</option>
            <option value="de">{t("languages.de")}</option>
          </select>
          {languageInvalid ? (
            <FieldError id="settings-language-error" role="alert">
              {t("errors.language")}
            </FieldError>
          ) : null}
          <p className="text-[0.78rem] leading-[1.4] text-muted-foreground">
            {t("languageHelp")}
          </p>
        </div>

        <div>
          <SubmitButton loading={pending}>
            {pending ? t("saving") : t("save")}
          </SubmitButton>
        </div>
      </form>
    </SettingsCard>
  );
}
