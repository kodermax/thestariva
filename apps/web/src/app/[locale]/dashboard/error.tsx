"use client";

import { logger } from "@thestariva/config";
import { ArrowLeft, RotateCcw } from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Link } from "~/i18n/navigation";

/**
 * Account-area error boundary: a database or media hiccup must never surface
 * as a bare Next.js error to a paying student. Progress is server-side, so
 * a retry is always safe.
 */
export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const t = useTranslations("Dashboard.error");

  useEffect(() => {
    logger.error("dashboard.render_failed", error);
  }, [error]);

  return (
    <section className="grid max-w-xl justify-items-start gap-5 py-[clamp(2rem,5vw,4rem)]">
      <h1 className="studio-destination-title">{t("title")}</h1>
      <p className="studio-intro">{t("description")}</p>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          className="studio-button studio-primary"
          onClick={reset}
        >
          <RotateCcw aria-hidden="true" />
          {t("tryAgain")}
        </button>
        <Link className="studio-button studio-outline" href="/dashboard">
          <ArrowLeft aria-hidden="true" />
          {t("back")}
        </Link>
      </div>
    </section>
  );
}
