"use client";

import { Button } from "@acme/ui";
import { useTranslations } from "next-intl";
import { useEffect } from "react";

export default function SettingsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Common");
  const ts = useTranslations("Settings");
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="space-y-6 p-10 pb-16 max-w-5xl">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">{ts("title")}</h1>
        <p className="text-muted-foreground">{ts("description")}</p>
      </div>

      <div className="flex items-center justify-center rounded-lg border p-16">
        <div className="text-center space-y-3">
          <h2 className="text-lg font-semibold">{ts("loadFailed")}</h2>
          <p className="text-muted-foreground text-sm max-w-sm">
            {error.message || t("unexpectedError")}
          </p>
          {error.digest && (
            <p className="text-muted-foreground/60 font-mono text-xs">
              {t("errorId")}&nbsp;{error.digest}
            </p>
          )}
          <Button onClick={reset} variant="outline" size="sm">
            {t("retry")}
          </Button>
        </div>
      </div>
    </div>
  );
}
