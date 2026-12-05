import { copyForLocale, type OtpEmailType } from "../translations";
import { EmailCodeCard, EmailFinePrint, EmailParagraph } from "./components";
import { EmailLayout } from "./layout";

export interface OtpSignInEmailProps {
  otp: string;
  /** Exact Better Auth OTP purpose. Falls back to the legacy boolean. */
  type?: OtpEmailType;
  /** @deprecated Pass `type` instead; kept for already-serialized job payloads. */
  isSignUp?: boolean;
  locale?: string;
}

export function resolveOtpEmailType({
  type,
  isSignUp,
}: Pick<OtpSignInEmailProps, "type" | "isSignUp">): OtpEmailType {
  return type ?? (isSignUp ? "email-verification" : "sign-in");
}

export default function OtpSignInEmail({
  otp = "123456",
  type,
  isSignUp = false,
  locale = "en",
}: OtpSignInEmailProps) {
  const resolved = copyForLocale(locale);
  const purpose = resolveOtpEmailType({ type, isSignUp });
  const copy = resolved.copy.otp[purpose];

  return (
    <EmailLayout
      locale={resolved.locale}
      preview={copy.preview}
      title={copy.title}
    >
      <EmailParagraph>{resolved.copy.common.greeting}</EmailParagraph>
      <EmailParagraph>{copy.intro}</EmailParagraph>
      <EmailCodeCard label={resolved.copy.common.codeLabel} code={otp} />
      <EmailParagraph>{resolved.copy.common.codeExpiry}</EmailParagraph>
      <EmailFinePrint>{copy.ignore}</EmailFinePrint>
    </EmailLayout>
  );
}
