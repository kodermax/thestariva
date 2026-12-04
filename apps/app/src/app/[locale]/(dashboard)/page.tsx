import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildMetadata } from "~/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return buildMetadata({
    locale,
    path: "",
    title: t("title"),
    description: t("description"),
  });
}

import {
  ChartAreaInteractive,
  DataTable,
  SectionCards,
} from "~/components/dashboard";
import { SiteHeader } from "~/components/layout";
import data from "./data.json";

export default function Page() {
  return (
    <>
      <SiteHeader />
      <div className="flex flex-1 flex-col">
        <div className="@container/main flex flex-1 flex-col gap-2">
          <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
            <SectionCards />
            <div className="px-4 lg:px-6">
              <ChartAreaInteractive />
            </div>
            <DataTable data={data} />
          </div>
        </div>
      </div>
    </>
  );
}
