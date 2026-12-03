import type { Metadata } from "next";
import { StudioDestination } from "../studio-destination";

export const metadata: Metadata = {
  title: "Privacy Policy | TheStariva",
};

export default function PrivacyPage() {
  return (
    <StudioDestination>
      <section className="grid max-w-xl gap-5">
        <h1 className="studio-destination-title">Privacy Policy</h1>
        <p className="studio-intro">
          The full studio privacy policy is pending publication.
        </p>
        <h2 className="studio-destination-subtitle">Using the site</h2>
        <p className="studio-intro">
          The cord calculator processes your measurements in your browser. The
          public site uses a country code supplied by its hosting provider to
          decide whether to show the Russian store notice.
        </p>
        <p className="studio-intro">
          Boosty processes payments through its own checkout. Review its privacy
          information before providing payment details.
        </p>
        <p className="studio-intro">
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
