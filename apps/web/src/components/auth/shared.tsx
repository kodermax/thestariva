"use client";

import { CircleCheck, Eye, EyeOff, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { type ReactNode, useState } from "react";

export const authPanelClass =
  "grid grid-cols-1 gap-5 [overflow-wrap:anywhere] motion-safe:animate-[studio-auth-in_350ms_var(--studio-ease)_both]";
export const authHeadingClass = "mb-1 grid gap-3";
export const authTitleClass =
  "text-balance font-serif text-[clamp(2.2rem,4vw,3.25rem)] leading-[1.08] font-medium tracking-[-0.045em]";
export const authSubClass =
  "text-[0.95rem] leading-[1.6] text-muted-foreground";
export const authFieldClass = "grid min-w-0 grid-cols-1 gap-2";
export const authFieldLabelClass =
  "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 text-sm font-semibold";
export const authInputClass =
  "min-h-13 w-full min-w-0 rounded-2xl border border-foreground/30 bg-white px-4 text-base text-foreground transition-[border-color,box-shadow] placeholder:text-muted-foreground/80 focus:border-ring focus:outline-none focus:ring-3 focus:ring-ring/15 aria-invalid:border-[#b4472f]";
export const authNoteClass =
  "text-center text-[0.86rem] leading-[1.6] text-muted-foreground [&_a]:font-semibold [&_a]:text-primary [&_a:hover]:underline [&_a:hover]:underline-offset-[0.3em] [&_button]:font-semibold [&_button]:text-primary [&_button:hover]:underline [&_button:hover]:underline-offset-[0.3em] [&_button:disabled]:cursor-not-allowed [&_button:disabled]:text-muted-foreground [&_button:disabled]:no-underline";

export function FormError({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      className="rounded-[0.55rem] border border-[color-mix(in_srgb,#b4472f_35%,transparent)] bg-[color-mix(in_srgb,#b4472f_7%,var(--background))] px-[0.95rem] py-3 text-[0.85rem] leading-normal text-[#8c3520]"
      role="alert"
    >
      {children}
    </p>
  );
}

export function FormSuccess({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p
      className="flex items-center gap-2.5 rounded-[0.55rem] border border-[color-mix(in_srgb,var(--primary)_40%,transparent)] bg-[color-mix(in_srgb,var(--primary)_12%,var(--background))] px-[0.95rem] py-3 text-[0.85rem] font-medium leading-normal text-[#3a4630]"
      role="status"
    >
      <CircleCheck
        className="size-[1.05rem] shrink-0 text-primary"
        aria-hidden="true"
      />
      {children}
    </p>
  );
}

export function FieldError({
  children,
  id,
  role,
}: {
  children?: ReactNode;
  id?: string;
  role?: "alert";
}) {
  if (!children) return null;
  return (
    <p
      id={id}
      role={role}
      className="text-[0.78rem] leading-[1.4] text-[#b4472f]"
    >
      {children}
    </p>
  );
}

export function SubmitButton({
  loading,
  children,
}: {
  loading: boolean;
  children: ReactNode;
}) {
  return (
    <button
      type="submit"
      className="studio-button studio-dark w-full text-[0.95rem] disabled:cursor-wait disabled:opacity-70"
      disabled={loading}
    >
      {loading && <Loader2 className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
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
  );
}

export function GoogleButton({
  loading,
  onClick,
}: {
  loading: boolean;
  onClick: () => void;
}) {
  const t = useTranslations("Auth");
  return (
    <button
      type="button"
      className="studio-button studio-outline w-full bg-white text-[0.95rem] [&_svg]:size-5"
      onClick={onClick}
      disabled={loading}
    >
      {loading ? (
        <Loader2 className="animate-spin" aria-hidden="true" />
      ) : (
        <GoogleIcon />
      )}
      {t("continueWithGoogle")}
    </button>
  );
}

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  autoComplete,
  invalid,
  describedBy,
  required,
}: {
  id: string;
  name?: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  invalid?: boolean;
  describedBy?: string;
  required?: boolean;
}) {
  const t = useTranslations("Auth");
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        id={id}
        name={name}
        className={`${authInputClass} pr-12`}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        autoComplete={autoComplete}
        aria-invalid={invalid}
        aria-describedby={describedBy}
        required={required}
      />
      <button
        type="button"
        className="absolute inset-y-1 right-1 grid w-11 place-items-center rounded-xl text-muted-foreground hover:bg-muted hover:text-foreground [&_svg]:size-5"
        onClick={() => setVisible((current) => !current)}
        aria-label={visible ? t("hidePassword") : t("showPassword")}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </button>
    </div>
  );
}
