import { env } from "@thestariva/config";

import { copyForLocale } from "../translations";
import {
  EmailButton,
  EmailFinePrint,
  EmailLink,
  EmailParagraph,
} from "./components";
import { EmailLayout } from "./layout";

export interface ResetPasswordEmailProps {
  resetLink?: string;
  locale?: string;
}

export default function ResetPasswordEmail({
  resetLink = `${env.APP_URL}/auth/reset-password?token=abc123`,
  locale = "en",
}: ResetPasswordEmailProps = {}) {
  const resolved = copyForLocale(locale);
  const copy = resolved.copy.resetPassword;

  return (
    <EmailLayout
      locale={resolved.locale}
      preview={copy.preview}
      title={copy.title}
    >
      <EmailParagraph>{resolved.copy.common.greeting}</EmailParagraph>
      <EmailParagraph>{copy.intro}</EmailParagraph>
      <EmailButton href={resetLink}>{copy.button}</EmailButton>
      <EmailParagraph>{resolved.copy.common.linkFallback}</EmailParagraph>
      <EmailLink href={resetLink} />
      <EmailFinePrint>
        {copy.expiry} {copy.ignore}
      </EmailFinePrint>
    </EmailLayout>
  );
}
