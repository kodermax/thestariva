"use client";

import { Button } from "@acme/ui";
import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { ErrorPageShell } from "~/components/error-page";

import "~/app/styles.css";

// Runs before paint on the server-rendered document so the page follows the
// OS color scheme; the effect below covers error boundaries triggered on the
// client, where React never executes script tags.
const themeScript = `
if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
  document.documentElement.classList.add("dark");
}
`;

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  useEffect(() => {
    if (window.matchMedia("(prefers-color-scheme: dark)").matches) {
      document.documentElement.classList.add("dark");
    }
  }, []);

  return (
    <html lang="en">
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: static theme bootstrap
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <title>Something went wrong</title>
        <ErrorPageShell
          code="500"
          title="Something got tangled"
          description="Do not worry, it happens to every maker. Take a breath and try again — your work is safe."
        >
          <Button onClick={() => retry()}>
            <RotateCcw data-icon="inline-start" />
            Try again
          </Button>
        </ErrorPageShell>
      </body>
    </html>
  );
}
