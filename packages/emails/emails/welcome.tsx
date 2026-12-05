import { APP_CONFIG } from "@thestariva/config";

import { copyForLocale, formatEmailCopy } from "../translations";
import { EmailButton, EmailLink, EmailParagraph } from "./components";
import { EmailLayout } from "./layout";

export interface WelcomeEmailProps {
  username: string;
  locale?: string;
}

export default function WelcomeEmail({
  username = "maker",
  locale = "en",
}: WelcomeEmailProps) {
  const resolved = copyForLocale(locale);
  const copy = resolved.copy.welcome;
  const homeUrl = APP_CONFIG.url.replace(/\/+$/, "");

  return (
    <EmailLayout
      locale={resolved.locale}
      preview={copy.preview}
      title={formatEmailCopy(copy.title, { username })}
    >
      <EmailParagraph>{formatEmailCopy(copy.intro)}</EmailParagraph>
      <EmailParagraph>{formatEmailCopy(copy.details)}</EmailParagraph>
      <EmailButton href={homeUrl}>{copy.button}</EmailButton>
      <EmailParagraph>{resolved.copy.common.linkFallback}</EmailParagraph>
      <EmailLink href={homeUrl} />
    </EmailLayout>
  );
}
