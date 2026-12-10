"use client";

import { Button } from "@thestariva/ui";
import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { MacrameHanging } from "~/components/error-page";

export default function SettingsError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const t = useTranslations("ErrorPages");
  const tCommon = useTranslations("Common");
  const ts = useTranslations("Settings");

  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? (error.digest as string)
      : undefined;

  return (
    <div className="max-w-5xl space-y-6 p-10 pb-16">
      <div className="space-y-1">
        <h1 className="font-bold text-2xl tracking-tight">{ts("title")}</h1>
        <p className="text-muted-foreground">{ts("description")}</p>
      </div>

      <div className="flex flex-col items-center justify-center gap-5 rounded-lg border p-16 text-center">
        <MacrameHanging className="h-14 w-36 text-primary/60" />
        <div className="space-y-2">
          <h2 className="font-semibold text-lg">{ts("loadFailed")}</h2>
          <p className="max-w-sm text-balance text-muted-foreground text-sm">
            {t("errorDescription")}
          </p>
          {digest ? (
            <p className="font-mono text-muted-foreground/60 text-xs">
              {tCommon("errorId")}&nbsp;{digest}
            </p>
          ) : null}
        </div>
        <Button onClick={() => retry()} variant="outline" size="sm">
          <RotateCcw data-icon="inline-start" />
          {t("tryAgain")}
        </Button>
      </div>
    </div>
  );
}
