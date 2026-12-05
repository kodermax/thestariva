import { Button } from "@thestariva/ui";
import { House } from "lucide-react";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { ErrorPageShell } from "~/components/error-page";

import "~/app/styles.css";

export const metadata: Metadata = {
  title: "404 — страница не найдена",
  description: "Страница, которую вы ищете, не существует.",
};

export default function GlobalNotFound() {
  return (
    <html lang="ru" suppressHydrationWarning>
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <ErrorPageShell
          code="404"
          title="Эта нить никуда не ведёт"
          description="Страница, которую вы ищете, распустилась — возможно, её перенесли, а может, её никогда не существовало."
        >
          <Button nativeButton={false} render={<Link href={"/" as Route} />}>
            <House data-icon="inline-start" />
            На главную
          </Button>
        </ErrorPageShell>
      </body>
    </html>
  );
}
