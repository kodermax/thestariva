"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { authClient } from "~/auth/client";
import {
  authFieldClass,
  authFieldLabelClass,
  FieldError,
  FormError,
  PasswordInput,
  SubmitButton,
} from "~/components/auth/shared";
import { useRouter } from "~/i18n/navigation";
import { setPasswordAction } from "~/lib/account-settings-actions";
import { SettingsCard } from "./settings-shell";

function PasswordField({
  id,
  name,
  label,
  value,
  onChange,
  autoComplete,
  error,
  help,
}: {
  id: string;
  name?: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  error?: string;
  help?: string;
}) {
  return (
    <div className={authFieldClass}>
      <label className={authFieldLabelClass} htmlFor={id}>
        {label}
      </label>
      <PasswordInput
        id={id}
        name={name}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        invalid={!!error}
        describedBy={error ? `${id}-error` : undefined}
        required
      />
      {error ? (
        <FieldError id={`${id}-error`} role="alert">
          {error}
        </FieldError>
      ) : null}
      {help ? (
        <p className="text-[0.78rem] leading-[1.4] text-muted-foreground">
          {help}
        </p>
      ) : null}
    </div>
  );
}

function validateNewPassword({
  newPassword,
  confirmPassword,
  currentPassword,
  t,
}: {
  newPassword: string;
  confirmPassword: string;
  currentPassword?: string;
  t: (key: string) => string;
}) {
  const errors: { newPassword?: string; confirmPassword?: string } = {};
  if (!newPassword) errors.newPassword = t("errors.newRequired");
  else if (newPassword.length < 8) errors.newPassword = t("errors.tooShort");
  else if (newPassword.length > 128) errors.newPassword = t("errors.tooLong");
  else if (currentPassword && newPassword === currentPassword) {
    errors.newPassword = t("errors.same");
  }
  if (!confirmPassword) errors.confirmPassword = t("errors.confirmRequired");
  else if (confirmPassword !== newPassword) {
    errors.confirmPassword = t("errors.mismatch");
  }
  return errors;
}

function ChangePasswordForm() {
  const t = useTranslations("Dashboard.settings.password");
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [revokeOtherSessions, setRevokeOtherSessions] = useState(true);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [currentPasswordError, setCurrentPasswordError] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");
  const [success, setSuccess] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");
    setCurrentPasswordError("");
    setNewPasswordError("");
    setConfirmPasswordError("");
    setSuccess(false);

    let invalid = false;
    if (!currentPassword) {
      setCurrentPasswordError(t("errors.currentRequired"));
      invalid = true;
    }
    const errors = validateNewPassword({
      currentPassword,
      newPassword,
      confirmPassword,
      t,
    });
    if (errors.newPassword) {
      setNewPasswordError(errors.newPassword);
      invalid = true;
    }
    if (errors.confirmPassword) {
      setConfirmPasswordError(errors.confirmPassword);
      invalid = true;
    }
    if (invalid) return;

    setLoading(true);
    try {
      const { error } = await authClient.changePassword({
        currentPassword,
        newPassword,
        revokeOtherSessions,
      });
      if (error) {
        if (error.code === "INVALID_PASSWORD") {
          setCurrentPasswordError(t("errors.invalidCurrent"));
        } else {
          setFormError(t("errors.generic"));
        }
        return;
      }
      setSuccess(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch {
      setFormError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={onSubmit} noValidate>
      {formError ? <FormError>{formError}</FormError> : null}
      {success ? (
        <p
          className="rounded-[0.55rem] border border-primary/30 bg-primary/8 px-[0.95rem] py-3 text-[0.85rem] leading-normal text-primary"
          role="status"
        >
          {t("changed")}
        </p>
      ) : null}
      <PasswordField
        id="current-password"
        label={t("currentPassword")}
        value={currentPassword}
        onChange={setCurrentPassword}
        autoComplete="current-password"
        error={currentPasswordError}
      />
      <PasswordField
        id="new-password"
        label={t("newPassword")}
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        error={newPasswordError}
        help={t("passwordHelp", { min: 8 })}
      />
      <PasswordField
        id="confirm-password"
        label={t("confirmPassword")}
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        error={confirmPasswordError}
      />
      <label className="flex items-start gap-3 text-[0.86rem] leading-normal">
        <input
          type="checkbox"
          className="mt-1 size-4 accent-foreground"
          checked={revokeOtherSessions}
          onChange={(event) => setRevokeOtherSessions(event.target.checked)}
        />
        <span>
          <span className="block font-semibold">
            {t("revokeOtherSessions")}
          </span>
          <span className="text-muted-foreground">
            {t("revokeOtherSessionsDescription")}
          </span>
        </span>
      </label>
      <div>
        <SubmitButton loading={loading}>
          {loading ? t("changing") : t("change")}
        </SubmitButton>
      </div>
    </form>
  );
}

function CreatePasswordForm({ onCreated }: { onCreated: () => void }) {
  const t = useTranslations("Dashboard.settings.password");
  const router = useRouter();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [newPasswordError, setNewPasswordError] = useState("");
  const [confirmPasswordError, setConfirmPasswordError] = useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setFormError("");
    setNewPasswordError("");
    setConfirmPasswordError("");

    const errors = validateNewPassword({ newPassword, confirmPassword, t });
    if (errors.newPassword) setNewPasswordError(errors.newPassword);
    if (errors.confirmPassword) setConfirmPasswordError(errors.confirmPassword);
    if (errors.newPassword || errors.confirmPassword) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.set("newPassword", newPassword);
      formData.set("confirmPassword", confirmPassword);
      const result = await setPasswordAction(formData);
      if (result.status === "error") {
        setFormError(t(`errors.${result.reason}`));
        return;
      }
      onCreated();
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch {
      setFormError(t("errors.generic"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="grid gap-5" onSubmit={onSubmit} noValidate>
      {formError ? <FormError>{formError}</FormError> : null}
      <PasswordField
        id="create-password"
        label={t("newPassword")}
        value={newPassword}
        onChange={setNewPassword}
        autoComplete="new-password"
        error={newPasswordError}
        help={t("passwordHelp", { min: 8 })}
      />
      <PasswordField
        id="create-confirm-password"
        label={t("confirmPassword")}
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        error={confirmPasswordError}
      />
      <div>
        <SubmitButton loading={loading}>
          {loading ? t("creating") : t("create")}
        </SubmitButton>
      </div>
    </form>
  );
}

export function PasswordSettingsForm({
  hasPassword,
}: {
  hasPassword: boolean;
}) {
  const t = useTranslations("Dashboard.settings.password");
  const [created, setCreated] = useState(false);
  return (
    <SettingsCard
      title={hasPassword ? t("title") : t("createTitle")}
      description={hasPassword ? t("description") : t("createDescription")}
    >
      {created ? (
        <p
          className="rounded-[0.55rem] border border-primary/30 bg-primary/8 px-[0.95rem] py-3 text-[0.85rem] leading-normal text-primary"
          role="status"
        >
          {t("created")}
        </p>
      ) : null}
      {hasPassword ? (
        <ChangePasswordForm />
      ) : (
        <CreatePasswordForm onCreated={() => setCreated(true)} />
      )}
    </SettingsCard>
  );
}
