"use client";

import { Button } from "@thestariva/ui";
import { RotateCcw } from "lucide-react";
import { useEffect } from "react";
import { ErrorPageShell } from "~/components/error-page";

import "~/app/styles.css";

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

  return (
    <html lang="ru">
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <title>Что-то пошло не так</title>
        <ErrorPageShell
          code="500"
          title="Что-то запуталось"
          description="Не переживайте, это бывает у каждой мастерицы. Сделайте вдох и попробуйте снова — ваша работа в безопасности."
        >
          <Button onClick={() => retry()}>
            <RotateCcw data-icon="inline-start" />
            Попробовать снова
          </Button>
        </ErrorPageShell>
      </body>
    </html>
  );
}
