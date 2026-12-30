import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { Link } from "~/i18n/navigation";
import { StudioHeader } from "../studio-header";
import { StudioMessage } from "../studio-message";

export const metadata: Metadata = {
  title: "404",
};

export default function NotFound() {
  const t = useTranslations("ErrorPages");

  return (
    <div className="studio studio-learning min-h-svh bg-background text-foreground">
      <StudioHeader />
      <StudioMessage
        notFound
        title={t("notFoundTitle")}
        description={t("notFoundDescription")}
      >
        <Link className="studio-button studio-dark" href="/">
          {t("backHome")}
        </Link>
      </StudioMessage>
    </div>
  );
}
