"use client";

import { useTranslations } from "next-intl";
import { useDeviceSelection } from "~/lib/use-device-list";

export function MaterialChecklist({
  userId,
  courseId,
  materials,
}: {
  userId: string;
  courseId: string;
  materials: string[];
}) {
  const t = useTranslations("StudioTools");
  const watch = useTranslations("Watch");
  const { selected, toggle, failed } = useDeviceSelection(
    `materials:${userId}:${courseId}`,
  );
  const count = materials.filter((item) => selected.has(item)).length;
  return (
    <section className="rounded-3xl bg-muted p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold tracking-tight">
          {watch("materialsTitle")}
        </h2>
        <span
          role="status"
          className="rounded-full bg-clay px-3 py-1 text-sm font-semibold tabular-nums"
        >
          {count} / {materials.length}
        </span>
      </div>
      <ul className="my-3 divide-y divide-border">
        {materials.map((item) => (
          <li key={item}>
            <label className="flex min-h-12 cursor-pointer items-center gap-3 py-3">
              <input
                className="peer size-5 shrink-0 accent-primary"
                type="checkbox"
                checked={selected.has(item)}
                onChange={() => toggle(item)}
              />
              <span className="peer-checked:text-muted-foreground peer-checked:line-through">
                {item}
              </span>
            </label>
          </li>
        ))}
      </ul>
      {failed ? (
        <p role="alert" className="text-sm text-red-800">
          {t("failed")}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">{t("local")}</p>
      )}
    </section>
  );
}
