import { isAdmin } from "@acme/auth/roles";
import { paths } from "@acme/config";
import { Badge, Button, Skeleton } from "@acme/ui";
import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { SiteHeader } from "~/components/layout";
import { Link, redirect } from "~/i18n/navigation";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminMasterclassesPage() {
  const t = await getTranslations("AdminMasterclasses");

  return (
    <>
      <SiteHeader title={t("title")} />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold">{t("title")}</h1>
          <Button render={<Link href={paths.admin.masterclassNew} />}>
            {t("newMasterclass")}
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

  const t = await getTranslations("AdminMasterclasses");
  const masterclasses = await api.admin.masterclasses.list();

  if (masterclasses.length === 0) {
    return <p className="text-muted-foreground">{t("empty")}</p>;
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
              /{mc.slug} · {t("lessonsCount", { count: mc.lessonsCount })}
            </div>
          </div>
          <Badge variant={mc.status === "published" ? "default" : "secondary"}>
            {mc.status === "published" ? t("published") : t("draft")}
          </Badge>
        </Link>
      ))}
    </div>
  );
}
