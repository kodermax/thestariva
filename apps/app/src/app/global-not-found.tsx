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

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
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
