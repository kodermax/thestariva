import { and, eq } from "drizzle-orm";

import { db } from "../client";
import { Lesson, Masterclass } from "../schema";
import { masterclassesToImport } from "./import-masterclasses.data";

/**
 * `bun db:import-masterclasses`: upserts the legacy masterclass catalog
 * (translated to en/fr/es/ru, see `import-masterclasses.data.ts`) into the
 * database pointed at by POSTGRES_URL.
 *
 * Idempotent: masterclasses are matched by slug, lessons by
 * (masterclassId, legacyVideoKey). Existing rows are updated in place, so
 * re-running after editing the data file syncs the content — except images:
 * once a masterclass exists, its cover/brief image URLs are managed through
 * the admin and the Vercel Blob migration, never overwritten back to the
 * legacy CDN URLs from the data file. Lessons added manually through the
 * admin (without a legacy video key) are never touched.
 *
 * Plain console output, like the other CLI scripts in this folder.
 */
async function main() {
  let created = 0;
  let updated = 0;
  let lessonsCreated = 0;
  let lessonsUpdated = 0;

  for (const input of masterclassesToImport) {
    const { lessons, coverUrl, briefImageUrl, ...masterclassContent } = input;

    const existing = await db.query.Masterclass.findFirst({
      where: (mc, { eq: eqOp }) => eqOp(mc.slug, input.slug),
    });

    let masterclassId: string;
    if (existing) {
      await db
        .update(Masterclass)
        .set(masterclassContent)
        .where(eq(Masterclass.id, existing.id));
      masterclassId = existing.id;
      updated += 1;
    } else {
      const [inserted] = await db
        .insert(Masterclass)
        .values({ ...masterclassContent, coverUrl, briefImageUrl })
        .returning({ id: Masterclass.id });
      if (!inserted) throw new Error(`Insert of ${input.slug} returned no row`);
      masterclassId = inserted.id;
      created += 1;
    }

    for (const lesson of lessons) {
      const existingLesson = await db.query.Lesson.findFirst({
        where: (l, { and: andOp, eq: eqOp }) =>
          andOp(
            eqOp(l.masterclassId, masterclassId),
            eqOp(l.legacyVideoKey, lesson.legacyVideoKey),
          ),
      });

      const values = { ...lesson, masterclassId };
      if (existingLesson) {
        await db
          .update(Lesson)
          .set(values)
          .where(
            and(
              eq(Lesson.masterclassId, masterclassId),
              eq(Lesson.legacyVideoKey, lesson.legacyVideoKey),
            ),
          );
        lessonsUpdated += 1;
      } else {
        await db.insert(Lesson).values(values);
        lessonsCreated += 1;
      }
    }

    console.log(
      `✓ ${input.slug} (${input.title}) — ${lessons.length} lesson(s)`,
    );
  }

  console.log(
    `\nDone: ${created} masterclass(es) created, ${updated} updated; ` +
      `${lessonsCreated} lesson(s) created, ${lessonsUpdated} updated.`,
  );
}

try {
  await main();
} catch (error) {
  console.error("✗ Import failed:", error);
  process.exitCode = 1;
}
process.exit();
