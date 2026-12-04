import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { SITE_NAME } from "~/lib/site";
import { StudioHeader } from "./studio-header";
import { StudioPageTransition } from "./studio-page-transition";

export function StudioDestination({
  children,
  backToTutorials = false,
}: {
  children: ReactNode;
  backToTutorials?: boolean;
}) {
  return (
    <div className="studio">
      <StudioHeader />
      <StudioPageTransition>
        <main>
          <div className="studio-shell studio-destination">
            <Link
              className="studio-text-link mb-8"
              href={backToTutorials ? "/#tutorials" : "/"}
              transitionTypes={["studio-nav"]}
            >
              <ArrowLeft aria-hidden="true" />
              {backToTutorials ? "Back to tutorials" : `Back to ${SITE_NAME}`}
            </Link>
            {children}
          </div>
        </main>
      </StudioPageTransition>
    </div>
  );
}
