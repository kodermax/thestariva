import { isAdmin } from "@acme/auth/roles";
import { paths } from "@acme/config";
import { Skeleton } from "@acme/ui";
import { isDefinedError } from "@orpc/client";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { LessonsManager } from "~/components/admin/lessons-manager";
import { MasterclassDelete } from "~/components/admin/masterclass-delete";
import { MasterclassForm } from "~/components/admin/masterclass-form";
import { SiteHeader } from "~/components/layout";
import { redirect } from "~/i18n/navigation";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

// Dynamic route: the admin id is request-bound, so there is nothing useful
// to prerender — a blocking route is the right model for an editor page.
export const instant = false;

export default async function MasterclassAdminPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = await getTranslations("AdminMasterclasses");

  return (
    <>
      <SiteHeader title={t("masterclass")} />
      <div className="flex flex-1 flex-col gap-8 p-4 lg:px-6">
        <Suspense fallback={<Skeleton className="h-64 w-full" />}>
          <MasterclassEditor id={id} />
        </Suspense>
      </div>
    </>
  );
}

async function MasterclassEditor({ id }: { id: string }) {
  const session = await getSession();
  if (!session?.user || !isAdmin(session.user)) {
    return redirect({ href: paths.dashboard.root, locale: await rootLocale() });
  }

  const masterclass = await api.admin.masterclasses
    .byId({ id })
    .catch((error) => {
      if (isDefinedError(error) && error.code === "NOT_FOUND") return null;
      throw error;
    });
  if (!masterclass) notFound();

  const t = await getTranslations("AdminMasterclasses");

  return (
    <>
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-xl font-semibold">{masterclass.title}</h1>
          <MasterclassDelete id={masterclass.id} title={masterclass.title} />
        </div>
        <MasterclassForm
          initialData={{
            id: masterclass.id,
            slug: masterclass.slug,
            title: masterclass.title,
            description: masterclass.description,
            published: masterclass.status === "published",
          }}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">{t("lessons")}</h2>
        <LessonsManager
          masterclassId={masterclass.id}
          lessons={masterclass.lessons.map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            description: lesson.description,
            sortOrder: lesson.sortOrder,
            videoStatus: lesson.videoStatus,
            durationSec: lesson.durationSec,
            fileSizeBytes: lesson.fileSizeBytes,
          }))}
        />
      </section>
    </>
  );
}
