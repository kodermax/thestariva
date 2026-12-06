import { copyForLocale, formatEmailCopy } from "../translations";
import {
  EmailButton,
  EmailCodeCard,
  EmailFinePrint,
  EmailLink,
  EmailParagraph,
} from "./components";
import { EmailLayout } from "./layout";

export interface MasterclassAccessEmailProps {
  customerName: string;
  masterclassTitle: string;
  /** One-time activation code, e.g. `K7PX-9M2W`. */
  code: string;
  /** Page where the student activates the code. */
  redeemUrl: string;
  locale?: string;
}

export default function MasterclassAccessEmail({
  customerName = "maker",
  masterclassTitle = "your masterclass",
  code = "K7PX-9M2W",
  redeemUrl = "https://thestariva.com/dashboard",
  locale = "en",
}: MasterclassAccessEmailProps) {
  const resolved = copyForLocale(locale);
  const copy = resolved.copy.masterclassAccess;
  const values = { username: customerName, masterclassTitle };

  return (
    <EmailLayout
      locale={resolved.locale}
      preview={formatEmailCopy(copy.preview, values)}
      title={formatEmailCopy(copy.title, values)}
    >
      <EmailParagraph>{formatEmailCopy(copy.intro, values)}</EmailParagraph>
      <EmailCodeCard label={copy.codeLabel} code={code} />
      <EmailParagraph>
        {formatEmailCopy(copy.instructions, values)}
      </EmailParagraph>
      <EmailButton href={redeemUrl}>{copy.button}</EmailButton>
      <EmailParagraph>{resolved.copy.common.linkFallback}</EmailParagraph>
      <EmailLink href={redeemUrl} />
      <EmailFinePrint>{formatEmailCopy(copy.ignore, values)}</EmailFinePrint>
    </EmailLayout>
  );
}
