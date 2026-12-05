import { isAdmin } from "@thestariva/auth/roles";
import { paths } from "@thestariva/config";
import type { Metadata, Route } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { getSession } from "~/auth/server";
import { AdminSiteHeader } from "~/components/admin/admin-site-header";
import { MasterclassForm } from "~/components/admin/masterclass-form";

export const metadata: Metadata = {
  title: "Новый мастер-класс",
  robots: { index: false, follow: false },
};

export default function NewMasterclassPage() {
  return (
    <>
      <AdminSiteHeader title="Новый мастер-класс" />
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
    return redirect(paths.dashboard.root as Route);
  }
  return <MasterclassForm />;
}
