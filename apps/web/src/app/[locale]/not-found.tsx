import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { Link } from "~/i18n/navigation";
import { StudioDestination } from "../studio-destination";

export const metadata: Metadata = {
  title: "404",
};

export default function NotFound() {
  const t = useTranslations("ErrorPages");

  return (
    <StudioDestination>
      <section className="grid max-w-xl justify-items-start gap-5">
        <h1 className="studio-destination-title">{t("notFoundTitle")}</h1>
        <p className="studio-intro">{t("notFoundDescription")}</p>
        <Link className="studio-button studio-primary" href="/">
          {t("backHome")}
        </Link>
      </section>
    </StudioDestination>
  );
}
