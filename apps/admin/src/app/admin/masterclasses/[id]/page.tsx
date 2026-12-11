import { isDefinedError } from "@orpc/client";
import { isAdmin } from "@thestariva/auth/roles";
import { paths } from "@thestariva/config";
import { Skeleton } from "@thestariva/ui";
import type { Metadata, Route } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { AdminSiteHeader } from "~/components/admin/admin-site-header";
import { LessonsManager } from "~/components/admin/lessons-manager";
import { MasterclassDelete } from "~/components/admin/masterclass-delete";
import { MasterclassForm } from "~/components/admin/masterclass-form";
import { api } from "~/orpc/server";

export const metadata: Metadata = {
  title: "Мастер-класс",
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

  return (
    <>
      <AdminSiteHeader title="Мастер-класс" />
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
    return redirect(paths.dashboard.root as Route);
  }

  const masterclass = await api.admin.masterclasses
    .byId({ id })
    .catch((error) => {
      if (isDefinedError(error) && error.code === "NOT_FOUND") return null;
      throw error;
    });
  if (!masterclass) notFound();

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
            subtitle: masterclass.subtitle,
            description: masterclass.description,
            whatYouLearn: masterclass.whatYouLearn,
            materials: masterclass.materials,
            briefHowTo: masterclass.briefHowTo,
            briefOutro: masterclass.briefOutro,
            translations: masterclass.translations,
            category: masterclass.category,
            level: masterclass.level,
            priceCents: masterclass.priceCents,
            currency: masterclass.currency,
            featured: masterclass.featured,
            sortOrder: masterclass.sortOrder,
            releaseAt: masterclass.releaseAt,
            boostyUrl: masterclass.boostyUrl,
            supportChatUrl: masterclass.supportChatUrl,
            coverUrl: masterclass.coverUrl,
            briefImageUrl: masterclass.briefImageUrl,
            published: masterclass.status === "published",
          }}
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Уроки</h2>
        <LessonsManager
          masterclassId={masterclass.id}
          lessons={masterclass.lessons.map((lesson) => ({
            id: lesson.id,
            title: lesson.title,
            description: lesson.description,
            sortOrder: lesson.sortOrder,
            free: lesson.free,
            translations: lesson.translations,
            videoStatus: lesson.videoStatus,
            videoError: lesson.videoError,
            durationSec: lesson.durationSec,
            fileSizeBytes: lesson.fileSizeBytes,
            audioTracks: lesson.audioTracks.map((track) => ({
              id: track.id,
              language: track.language,
              status: track.status,
              durationSec: track.durationSec,
              error: track.error,
            })),
            subtitleTracks: lesson.subtitleTracks.map((track) => ({
              id: track.id,
              language: track.language,
              videoVersion: track.videoVersion,
              status: track.status,
              error: track.error,
            })),
            subtitleVideoVersion: lesson.subtitleVideoVersion,
          }))}
        />
      </section>
    </>
  );
}
