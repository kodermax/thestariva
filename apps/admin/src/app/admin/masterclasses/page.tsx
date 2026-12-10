import { isAdmin } from "@thestariva/auth/roles";
import { paths } from "@thestariva/config";
import { Badge, Button, Skeleton } from "@thestariva/ui";
import type { Metadata, Route } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { AdminSiteHeader } from "~/components/admin/admin-site-header";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  title: "Мастер-классы",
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
      <AdminSiteHeader title="Мастер-классы" />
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
    return redirect(paths.dashboard.root as Route);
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
            <div className="font-medium">
              {mc.title}
              {mc.featured && (
                <Badge variant="outline" className="ml-2">
                  избранный
                </Badge>
              )}
            </div>
            <div className="text-muted-foreground text-sm">
              /{mc.slug} · {formatLessonsCount(mc.lessonsCount)} ·{" "}
              {mc.priceCents === 0
                ? "бесплатный"
                : `${(mc.priceCents / 100).toFixed(2)} ${mc.currency}`}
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
