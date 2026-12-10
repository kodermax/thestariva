"use client";

import { Button } from "@thestariva/ui";
import { House, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { MacrameHanging } from "~/components/error-page";
import { Link } from "~/i18n/navigation";

export default function DashboardError({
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
    <div className="flex flex-1 flex-col items-center justify-center gap-6 p-10 text-center">
      <MacrameHanging className="h-16 w-40 text-primary/60" />
      <div className="space-y-2">
        <h2 className="font-semibold text-xl tracking-tight">
          {t("errorTitle")}
        </h2>
        <p className="max-w-sm text-balance text-muted-foreground text-sm">
          {t("errorDescription")}
        </p>
        {digest ? (
          <p className="font-mono text-muted-foreground/60 text-xs">
            {tCommon("errorId")}&nbsp;{digest}
          </p>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Button onClick={() => retry()} size="sm">
          <RotateCcw data-icon="inline-start" />
          {t("tryAgain")}
        </Button>
        <Button
          nativeButton={false}
          variant="outline"
          size="sm"
          render={<Link href="/" />}
        >
          <House data-icon="inline-start" />
          {t("backHome")}
        </Button>
      </div>
    </div>
  );
}
