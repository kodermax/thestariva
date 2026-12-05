import type { Metadata } from "next";
import { SITE_NAME } from "~/lib/site";
import { StudioDestination } from "../studio-destination";

export const metadata: Metadata = {
  title: `Terms of Service | ${SITE_NAME}`,
};

export default function TermsPage() {
  return (
    <StudioDestination>
      <section className="grid max-w-xl gap-5">
        <h1 className="studio-destination-title">Terms of Service</h1>
        <p className="studio-intro">
          The full studio terms are pending publication.
        </p>
        <h2 className="studio-destination-subtitle" data-studio-reveal="">
          Tutorial purchases
        </h2>
        <p className="studio-intro" data-studio-reveal="">
          Tutorial listings on {SITE_NAME} are previews. If you purchase through
          Boosty, review the offer and checkout terms shown there before paying.
        </p>
        <p className="studio-intro" data-studio-reveal="">
          For questions about tutorial access, cancellations, or refunds, email{" "}
          <a className="studio-text-link" href="mailto:hello@thestariva.com">
            hello@thestariva.com
          </a>
          .
        </p>
      </section>
    </StudioDestination>
  );
}
