"use client";

import { paths } from "@thestariva/config";
import { Button } from "@thestariva/ui";
import { RotateCcw } from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useEffect } from "react";
import { ErrorPageShell } from "~/components/error-page";

export default function AdminError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const digest =
    error instanceof Error && "digest" in error
      ? (error.digest as string)
      : undefined;

  return (
    <ErrorPageShell
      code="500"
      title="Что-то пошло не так"
      description="Не удалось загрузить этот раздел админки. Попробуйте ещё раз."
      digest={digest}
      digestLabel="Код ошибки:"
    >
      <Button onClick={() => retry()}>
        <RotateCcw data-icon="inline-start" />
        Повторить
      </Button>
      <Button
        nativeButton={false}
        variant="outline"
        render={<Link href={paths.admin.root as Route} />}
      >
        В админку
      </Button>
    </ErrorPageShell>
  );
}
