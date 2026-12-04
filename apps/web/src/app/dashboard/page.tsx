import type { Metadata } from "next";
import { StudioDestination } from "../studio-destination";

export const metadata: Metadata = {
  title: "Redeem Your Studio Access Code | TheStariva",
  robots: { index: false, follow: false },
};

export default function RedeemPage() {
  return (
    <StudioDestination>
      <section className="grid max-w-xl justify-items-start gap-5">
        <h1 className="studio-destination-title">
          Redeem your Studio Access Code
        </h1>
        <p className="studio-intro">
          Open the Boosty post you purchased to find your Studio Access Code.
          Online redemption is currently unavailable. Email the studio with the
          tutorial name and your Boosty order reference for help getting access.
        </p>
        <a
          className="studio-button studio-primary"
          href="mailto:hello@thestariva.com?subject=Studio%20access%20help"
        >
          Contact Support
        </a>
        <a className="studio-text-link" href="/login">
          Sign in to your Studio account
        </a>
      </section>
    </StudioDestination>
  );
}
