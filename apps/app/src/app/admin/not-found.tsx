import { paths } from "@thestariva/config";
import { Button } from "@thestariva/ui";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { ErrorPageShell } from "~/components/error-page";

export const metadata: Metadata = {
  title: "Страница не найдена",
};

export default function AdminNotFound() {
  return (
    <ErrorPageShell
      code="404"
      title="Страница не найдена"
      description="Такой страницы в админке нет — возможно, она была удалена или ссылка устарела."
    >
      <Button
        nativeButton={false}
        render={<Link href={paths.admin.root as Route} />}
      >
        В админку
      </Button>
    </ErrorPageShell>
  );
}
