import { Button } from "@acme/ui";
import { House } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { ErrorPageShell } from "~/components/error-page";

import "~/app/styles.css";

export const metadata: Metadata = {
  title: "404 — Page not found",
  description: "The page you are looking for does not exist.",
};

// Runs before paint so the page follows the OS color scheme; this file
// bypasses the root layout, so no theme provider is available.
const themeScript = `
if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
  document.documentElement.classList.add("dark");
}
`;

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static theme bootstrap
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <ErrorPageShell
          code="404"
          title="This thread leads nowhere"
          description="The page you are looking for has unravelled — it may have been moved, or perhaps it never existed."
        >
          <Button nativeButton={false} render={<Link href={"/" as Route} />}>
            <House data-icon="inline-start" />
            Back to homepage
          </Button>
        </ErrorPageShell>
      </body>
    </html>
  );
}
