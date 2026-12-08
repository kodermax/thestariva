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
import { type RedeemCodeState, redeemCodeAction } from "~/lib/account-actions";

const initialState: RedeemCodeState = { status: "idle" };

export function RedeemCodeForm() {
  const t = useTranslations("Dashboard.redeem");
  const [state, formAction, pending] = useActionState(
    redeemCodeAction,
    initialState,
  );
  const invalidCode = state.status === "error" && state.reason === "invalid";

  return (
    <form className="grid gap-4" action={formAction} noValidate>
      {state.status === "error" && state.reason !== "invalid" ? (
        <FormError>{t(`errors.${state.reason}`)}</FormError>
      ) : null}
      {state.status === "success" ? (
        <FormSuccess>{t("success")}</FormSuccess>
      ) : null}
      <div className={authFieldClass}>
        <label className={authFieldLabelClass} htmlFor="redeem-code">
          {t("label")}
        </label>
        <input
          id="redeem-code"
          name="code"
          className={`${authInputClass} uppercase`}
          type="text"
          inputMode="text"
          autoComplete="off"
          spellCheck={false}
          placeholder={t("placeholder")}
          aria-invalid={invalidCode}
          aria-describedby={invalidCode ? "redeem-code-error" : undefined}
          required
        />
        {invalidCode ? (
          <FieldError id="redeem-code-error" role="alert">
            {t("errors.invalid")}
          </FieldError>
        ) : null}
      </div>
      <SubmitButton loading={pending}>
        {pending ? t("activating") : t("activate")}
      </SubmitButton>
    </form>
  );
}
