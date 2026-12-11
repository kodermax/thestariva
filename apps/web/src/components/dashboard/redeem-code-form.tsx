"use client";

import type { Route } from "next";
import { useTranslations } from "next-intl";
import { useActionState, useEffect } from "react";
import {
  authFieldClass,
  authFieldLabelClass,
  authInputClass,
  FieldError,
  FormError,
  FormSuccess,
  SubmitButton,
} from "~/components/auth/shared";
import { useRouter } from "~/i18n/navigation";
import { type RedeemCodeState, redeemCodeAction } from "~/lib/account-actions";

const initialState: RedeemCodeState = { status: "idle" };

export function RedeemCodeForm() {
  const t = useTranslations("Dashboard.redeem");
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    redeemCodeAction,
    initialState,
  );
  const invalidCode = state.status === "error" && state.reason === "invalid";

  // Activation is the start of the learning flow, not the end: take the
  // student straight into the class they just unlocked. refresh() covers
  // the case where the form already sits on that (locked) page.
  useEffect(() => {
    if (state.status !== "success") return;
    router.push(
      `/dashboard/masterclasses/${encodeURIComponent(state.slug)}` as Route,
    );
    router.refresh();
  }, [state, router]);

  return (
    <form className="grid gap-4" action={formAction} noValidate>
      {state.status === "error" && state.reason !== "invalid" ? (
        <FormError>{t(`errors.${state.reason}`)}</FormError>
      ) : null}
      {state.status === "success" ? (
        <FormSuccess>{t("success", { title: state.title })}</FormSuccess>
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
