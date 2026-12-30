import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import {
  AccountNav,
  type AccountNavSection,
} from "~/components/dashboard/account-nav";
import { Link } from "~/i18n/navigation";
import { SITE_NAME } from "~/lib/site";
import { StudioHeader } from "./studio-header";
import { StudioPageTransition } from "./studio-page-transition";

export function StudioDestination({
  children,
  backToTutorials = false,
  accountArea = false,
  accountSection = "overview",
}: {
  children: ReactNode;
  backToTutorials?: boolean;
  /** Signed-in account pages: they have their own contextual breadcrumbs. */
  accountArea?: boolean;
  accountSection?: AccountNavSection;
}) {
  const t = useTranslations("Destination");

  const backLink = (
    <Link
      className="studio-text-link mb-3 min-h-11"
      href={backToTutorials ? "/#tutorials" : "/"}
      transitionTypes={["studio-nav"]}
    >
      <ArrowLeft aria-hidden="true" />
      {backToTutorials
        ? t("backToTutorials")
        : t("backHome", { siteName: SITE_NAME })}
    </Link>
  );
  const shellClassName =
    "studio-shell studio-destination pt-3 pb-[clamp(3rem,6vw,5.5rem)]";

  return (
    <div
      className={`studio ${accountArea || backToTutorials ? "studio-learning" : ""} min-h-screen bg-background text-foreground`}
    >
      <StudioHeader />
      {accountArea ? (
        <main>
          <div className={shellClassName}>
            <AccountNav active={accountSection} />
            <StudioPageTransition>
              <div>{children}</div>
            </StudioPageTransition>
          </div>
        </main>
      ) : (
        <StudioPageTransition>
          <main>
            <div className={shellClassName}>
              {backLink}
              {children}
            </div>
          </main>
        </StudioPageTransition>
      )}
    </div>
  );
}
