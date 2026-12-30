"use client";

import { logger } from "@thestariva/config";
import { RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useTransition } from "react";
import { Link } from "~/i18n/navigation";
import { Wordmark } from "./studio-header";
import { StudioMessage } from "./studio-message";

export type ErrorProps = {
  error: Error & { digest?: string };
  retry: () => void;
};

export function StudioError({
  error,
  retry,
  dashboard = false,
}: ErrorProps & { dashboard?: boolean }) {
  const t = useTranslations("Dashboard.error");
  const pages = useTranslations("ErrorPages");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    logger.error(
      dashboard ? "dashboard.render_failed" : "web.render_failed",
      error,
    );
  }, [dashboard, error]);

  return (
    <div className="studio studio-learning min-h-svh bg-background text-foreground">
      <header className="studio-shell flex min-h-20 items-center">
        <Wordmark />
      </header>
      <StudioMessage
        title={t("title")}
        description={dashboard ? t("description") : pages("loadFailed")}
      >
        <button
          type="button"
          className="studio-button studio-dark disabled:opacity-70"
          disabled={pending}
          aria-busy={pending}
          onClick={() => startTransition(retry)}
        >
          <RotateCcw
            aria-hidden="true"
            className={pending ? "motion-safe:animate-spin" : ""}
          />
          {t("tryAgain")}
        </button>
        <Link
          className="studio-button border-foreground/30 hover:bg-background"
          href={dashboard ? "/dashboard" : "/"}
        >
          {dashboard ? t("back") : pages("backHome")}
        </Link>
      </StudioMessage>
    </div>
  );
}
