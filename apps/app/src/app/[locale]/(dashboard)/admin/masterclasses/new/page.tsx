import { isAdmin } from "@acme/auth/roles";
import { paths } from "@acme/config";
import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { MasterclassForm } from "~/components/admin/masterclass-form";
import { SiteHeader } from "~/components/layout";
import { redirect } from "~/i18n/navigation";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function NewMasterclassPage() {
  return (
    <>
      <SiteHeader title="Новый мастер-класс" />
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-6">
        <h1 className="text-xl font-semibold">Новый мастер-класс</h1>
        <Suspense>
          <GuardedForm />
        </Suspense>
      </div>
    </>
  );
}

async function GuardedForm() {
  const session = await getSession();
  if (!session?.user || !isAdmin(session.user)) {
    return redirect({ href: paths.dashboard.root, locale: await rootLocale() });
  }
  return <MasterclassForm />;
}
