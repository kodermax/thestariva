import type { Metadata } from "next";
import { SITE_NAME } from "~/lib/site";
import { StudioDestination } from "../studio-destination";

export const metadata: Metadata = {
  title: `Redeem Your Studio Access Code | ${SITE_NAME}`,
  robots: { index: false, follow: false },
};

export default function RedeemPage() {
  return (
    <StudioDestination>
      <section className="grid max-w-xl justify-items-start gap-5">
        <h1 className="studio-destination-title">
          Redeem your Studio Access Code
        </h1>
        <p className="studio-intro" data-studio-reveal="">
          Open the Boosty post you purchased to find your Studio Access Code.
          Online redemption is currently unavailable. Email the studio with the
          tutorial name and your Boosty order reference for help getting access.
        </p>
        <a
          className="studio-button studio-primary"
          data-studio-reveal=""
          href="mailto:hello@thestariva.com?subject=Studio%20access%20help"
        >
          Contact Support
        </a>
        <a className="studio-text-link" href="/login" data-studio-reveal="">
          Sign in to your Studio account
        </a>
      </section>
    </StudioDestination>
  );
}
