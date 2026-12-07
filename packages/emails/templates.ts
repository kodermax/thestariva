import { normalizeEmailLocale } from "@thestariva/config";

import MasterclassAccessEmail, {
  type MasterclassAccessEmailProps,
} from "./emails/masterclass-access";
import OtpSignInEmail, {
  type OtpSignInEmailProps,
  resolveOtpEmailType,
} from "./emails/otp-sign-in";
import ResetPasswordEmail from "./emails/reset-password";
import WelcomeEmail from "./emails/welcome";
import { sendEmail } from "./send";
import { emailCopy, formatEmailCopy } from "./translations";

const templates = {
  "masterclass-access": MasterclassAccessEmail,
  "otp-sign-in": OtpSignInEmail,
  "reset-password": ResetPasswordEmail,
  welcome: WelcomeEmail,
};

export type EmailTemplate = keyof typeof templates;

type TemplateProps<T extends EmailTemplate> = NonNullable<
  Parameters<(typeof templates)[T]>[0]
>;

/**
 * A template email as plain JSON: template name + props instead of a React
 * element, so it can cross a process boundary (a Trigger.dev task payload) and be
 * rendered by whoever sends it. `subject` may be omitted; the localized
 * default is derived from the same template props as the body.
 */
export type TemplateEmail = {
  [T in EmailTemplate]: {
    template: T;
    to: string[];
    subject?: string;
    props: TemplateProps<T>;
  };
}[EmailTemplate];

/** Localized transactional subject for producers that do not override it. */
export function getEmailSubject<T extends EmailTemplate>(
  template: T,
  props: TemplateProps<T>,
) {
  const locale =
    normalizeEmailLocale((props as { locale?: string } | undefined)?.locale) ??
    "en";
  const copy = emailCopy[locale];

  switch (template) {
    case "masterclass-access": {
      const accessProps = props as MasterclassAccessEmailProps;
      return formatEmailCopy(copy.masterclassAccess.subject, {
        masterclassTitle: accessProps.masterclassTitle,
      });
    }
    case "otp-sign-in": {
      const otpProps = props as OtpSignInEmailProps;
      return copy.otp[resolveOtpEmailType(otpProps)].subject;
    }
    case "reset-password":
      return copy.resetPassword.subject;
    case "welcome":
      return formatEmailCopy(copy.welcome.subject);
  }
}

/** Adds the localized default subject before a payload crosses a process boundary. */
export function withEmailSubject(message: TemplateEmail): TemplateEmail {
  return {
    ...message,
    subject:
      message.subject ?? getEmailSubject(message.template, message.props),
  };
}

/** Renders `message.template` with its props and sends it. */
export function sendTemplateEmail(
  message: TemplateEmail,
  options?: { idempotencyKey?: string },
) {
  const { template, to, subject, props } = message;
  // The union guarantees `props` matches `template`; TS can't correlate the
  // two through the lookup, hence the widened component type.
  const Template = templates[template] as (props: unknown) => React.ReactNode;

  return sendEmail({
    to,
    subject: subject ?? getEmailSubject(template, props),
    react: Template(props),
    ...(options?.idempotencyKey
      ? { idempotencyKey: options.idempotencyKey }
      : {}),
  });
}
