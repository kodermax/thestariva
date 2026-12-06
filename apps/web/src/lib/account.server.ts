import "server-only";

import { db, eq, Masterclass, MasterclassEnrollment } from "@thestariva/db";

import type { Locale } from "~/i18n/routing";
import { type CatalogMasterclass, localizeCatalog } from "~/lib/masterclasses";
import { getPublishedMasterclasses } from "~/lib/masterclasses.server";

export type AccountDashboardData = {
  owned: CatalogMasterclass[];
  free: CatalogMasterclass[];
};

/**
 * Account-visible masterclasses for one signed-in user. Enrollment rows are
 * request-time private data; the public catalog itself stays cached and is
 * only filtered here.
 */
export async function getAccountDashboardData(
  userId: string,
  locale: Locale,
): Promise<AccountDashboardData> {
  const [enrollments, catalog] = await Promise.all([
    db
      .select({ slug: Masterclass.slug })
      .from(MasterclassEnrollment)
      .innerJoin(
        Masterclass,
        eq(MasterclassEnrollment.masterclassId, Masterclass.id),
      )
      .where(eq(MasterclassEnrollment.userId, userId)),
    getPublishedMasterclasses(),
  ]);

  const localized = localizeCatalog(catalog, locale);
  const ownedSlugs = new Set(enrollments.map(({ slug }) => slug));

  return {
    owned: localized.filter((masterclass) => ownedSlugs.has(masterclass.slug)),
    free: localized.filter(
      (masterclass) =>
        masterclass.priceCents === 0 && !ownedSlugs.has(masterclass.slug),
    ),
  };
}
