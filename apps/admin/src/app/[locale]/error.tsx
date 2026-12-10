"use client";

import { Button } from "@thestariva/ui";
import { House, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { ErrorPageShell } from "~/components/error-page";
import { Link } from "~/i18n/navigation";

export default function LocaleError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const t = useTranslations("ErrorPages");
  const tCommon = useTranslations("Common");

  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? (error.digest as string)
      : undefined;

  return (
    <ErrorPageShell
      code="500"
      title={t("errorTitle")}
      description={t("errorDescription")}
      digest={digest}
      digestLabel={tCommon("errorId")}
    >
      <Button onClick={() => retry()}>
        <RotateCcw data-icon="inline-start" />
        {t("tryAgain")}
      </Button>
      <Button nativeButton={false} variant="outline" render={<Link href="/" />}>
        <House data-icon="inline-start" />
        {t("backHome")}
      </Button>
    </ErrorPageShell>
  );
}
