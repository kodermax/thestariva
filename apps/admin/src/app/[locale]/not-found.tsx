import { Button } from "@thestariva/ui";
import { House } from "lucide-react";
import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { ErrorPageShell } from "~/components/error-page";
import { Link } from "~/i18n/navigation";

export const metadata: Metadata = {
  title: "404",
};

export default function NotFound() {
  const t = useTranslations("ErrorPages");

  return (
    <ErrorPageShell
      code="404"
      title={t("notFoundTitle")}
      description={t("notFoundDescription")}
    >
      <Button nativeButton={false} render={<Link href="/" />}>
        <House data-icon="inline-start" />
        {t("backHome")}
      </Button>
    </ErrorPageShell>
  );
}
