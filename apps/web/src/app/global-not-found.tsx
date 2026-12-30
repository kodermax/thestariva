import type { Metadata } from "next";
import { StudioMessage } from "./studio-message";

import "~/app/styles.css";

export const metadata: Metadata = {
  title: "404 — Page not found",
  description: "The page you are looking for does not exist.",
};

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="studio studio-learning grid min-h-svh items-center bg-background text-foreground">
        <StudioMessage
          notFound
          title="This thread leads nowhere"
          description="The page you are looking for has unravelled — it may have been moved, or perhaps it never existed."
        >
          <a className="studio-button studio-dark" href="/">
            Back to homepage
          </a>
        </StudioMessage>
      </body>
    </html>
  );
}
