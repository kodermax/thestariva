import type { Metadata } from "next";

import "~/app/styles.css";

export const metadata: Metadata = {
  title: "404 — Page not found",
  description: "The page you are looking for does not exist.",
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="grid min-h-screen place-items-center bg-background px-6 font-sans text-foreground">
        <main className="grid max-w-xl justify-items-start gap-5">
          <p className="studio-kicker">404</p>
          <h1 className="studio-destination-title">
            This thread leads nowhere
          </h1>
          <p className="studio-intro">
            The page you are looking for has unravelled — it may have been
            moved, or perhaps it never existed.
          </p>
          <a className="studio-button studio-primary" href="/">
            Back to homepage
          </a>
        </main>
      </body>
    </html>
  );
}
