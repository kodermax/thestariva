import type { Metadata } from "next";
import { StudioDestination } from "../studio-destination";

export const metadata: Metadata = {
  title: "Terms of Service | TheStariva",
};

export default function TermsPage() {
  return (
    <StudioDestination>
      <section className="grid max-w-xl gap-5">
        <h1 className="studio-destination-title">Terms of Service</h1>
        <p className="studio-intro">
          The full studio terms are pending publication.
        </p>
        <h2 className="studio-destination-subtitle">Tutorial purchases</h2>
        <p className="studio-intro">
          Tutorial listings on TheStariva are previews. If you purchase through
          Boosty, review the offer and checkout terms shown there before paying.
        </p>
        <p className="studio-intro">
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
