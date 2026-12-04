import type { Metadata } from "next";
import { SITE_NAME } from "~/lib/site";
import { StudioDestination } from "../studio-destination";

export const metadata: Metadata = {
  title: `Privacy Policy | ${SITE_NAME}`,
};

export default function PrivacyPage() {
  return (
    <StudioDestination>
      <section className="grid max-w-xl gap-5">
        <h1 className="studio-destination-title">Privacy Policy</h1>
        <p className="studio-intro">
          The full studio privacy policy is pending publication.
        </p>
        <h2 className="studio-destination-subtitle" data-studio-reveal="">
          Using the site
        </h2>
        <p className="studio-intro" data-studio-reveal="">
          The public site uses a country code supplied by its hosting provider
          to decide whether to show the Russian store notice.
        </p>
        <p className="studio-intro" data-studio-reveal="">
          Boosty processes payments through its own checkout. Review its privacy
          information before providing payment details.
        </p>
        <p className="studio-intro" data-studio-reveal="">
          For privacy questions or requests about your information, email{" "}
          <a className="studio-text-link" href="mailto:hello@thestariva.com">
            hello@thestariva.com
          </a>
          .
        </p>
      </section>
    </StudioDestination>
  );
}
