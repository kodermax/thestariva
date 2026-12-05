import { isAdmin } from "@acme/auth/roles";
import { paths } from "@acme/config";
import { Badge, Button, Skeleton } from "@acme/ui";
import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { SiteHeader } from "~/components/layout";
import { Link, redirect } from "~/i18n/navigation";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

function formatLessonsCount(count: number) {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return `${count} урок`;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} урока`;
  }
  return `${count} уроков`;
}

export default function AdminMasterclassesPage() {
  return (
    <>
      <SiteHeader title="Мастер-классы" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">Мастер-классы</h1>
          <Button render={<Link href={paths.admin.masterclassNew} />}>
            Новый мастер-класс
          </Button>
        </div>
        <Suspense fallback={<Skeleton className="h-40 w-full" />}>
          <MasterclassList />
        </Suspense>
      </div>
    </>
  );
}

async function MasterclassList() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session.user)) {
    return redirect({ href: paths.dashboard.root, locale: await rootLocale() });
  }

  const masterclasses = await api.admin.masterclasses.list();

  if (masterclasses.length === 0) {
    return <p className="text-muted-foreground">Пока нет мастер-классов.</p>;
  }

  return (
    <div className="divide-y rounded-md border">
      {masterclasses.map((mc) => (
        <Link
          key={mc.id}
          href={paths.admin.masterclass(mc.id)}
          className="flex items-center justify-between gap-4 p-4 hover:bg-muted/50"
        >
          <div className="min-w-0">
            <div className="font-medium">{mc.title}</div>
            <div className="text-muted-foreground text-sm">
              /{mc.slug} · {formatLessonsCount(mc.lessonsCount)}
            </div>
          </div>
          <Badge variant={mc.status === "published" ? "default" : "secondary"}>
            {mc.status === "published" ? "опубликован" : "черновик"}
          </Badge>
        </Link>
      ))}
    </div>
  );
}
