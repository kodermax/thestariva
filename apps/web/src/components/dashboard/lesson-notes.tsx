"use client";

import { BookmarkPlus, ChevronDown, Pencil, Play, Trash2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { type RefObject, useState } from "react";
import { useDeviceList } from "~/lib/use-device-list";

type Bookmark = { second: number; text: string };

function isBookmark(item: unknown): item is Bookmark {
  return (
    typeof item === "object" &&
    item !== null &&
    "second" in item &&
    typeof item.second === "number" &&
    Number.isSafeInteger(item.second) &&
    item.second >= 0 &&
    "text" in item &&
    typeof item.text === "string"
  );
}

function timestamp(second: number) {
  const minutes = Math.floor(second / 60);
  return `${minutes}:${String(second % 60).padStart(2, "0")}`;
}

export function LessonNotes({
  userId,
  lessonId,
  videoRef,
  dismissEndscreen,
}: {
  userId: string;
  lessonId: string;
  videoRef: RefObject<HTMLVideoElement | null>;
  dismissEndscreen: () => void;
}) {
  const t = useTranslations("StudioTools");
  const { items, update, failed } = useDeviceList(
    `notes:${userId}:${lessonId}`,
    isBookmark,
  );
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Bookmark | null>(null);

  function startNote(existing?: Bookmark) {
    const video = videoRef.current;
    if (!video) return;
    video.pause();
    dismissEndscreen();
    const second = Math.floor(
      video.ended ? Math.max(0, video.duration - 1) : video.currentTime,
    );
    setDraft(
      existing ??
        items.find((item) => item.second === second) ?? { second, text: "" },
    );
    setOpen(true);
  }

  function jump(second: number) {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = second;
    dismissEndscreen();
    video.scrollIntoView({ block: "center" });
    void video.play().catch(() => {
      // A browser may require a second tap on the player's own play control.
    });
  }

  return (
    <section className="mt-3 rounded-2xl bg-muted px-3 py-2">
      <div className="flex flex-wrap items-center justify-between gap-x-3">
        <button
          type="button"
          className="flex min-h-11 items-center gap-2 px-1 text-sm font-semibold"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <ChevronDown
            className={`size-4 ${open ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
          {t("notes")} ({items.length})
        </button>
        <button
          type="button"
          className="studio-button studio-button-sm bg-clay hover:bg-clay-hover disabled:opacity-60"
          disabled={!!draft && open}
          onClick={() => startNote(draft ?? undefined)}
        >
          <BookmarkPlus aria-hidden="true" />
          {t("add")}
        </button>
      </div>
      {open && (
        <div className="grid gap-3 px-1 py-3">
          {draft && (
            <form
              className="grid gap-3"
              onSubmit={(event) => {
                event.preventDefault();
                if (
                  update((current) =>
                    [
                      ...current.filter((item) => item.second !== draft.second),
                      { ...draft, text: draft.text.trim() },
                    ].sort((a, b) => a.second - b.second),
                  )
                )
                  setDraft(null);
              }}
            >
              <label className="grid gap-2 text-sm font-semibold">
                {timestamp(draft.second)} — {t("optional")}
                <textarea
                  rows={2}
                  maxLength={2000}
                  value={draft.text}
                  onChange={(event) =>
                    setDraft({ ...draft, text: event.target.value })
                  }
                  className="w-full resize-y rounded-xl border border-border bg-background p-3 text-base font-normal focus:outline-ring"
                />
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  className="studio-button studio-button-sm studio-dark"
                  type="submit"
                >
                  {t("save")}
                </button>
                <button
                  className="studio-button studio-button-sm"
                  type="button"
                  onClick={() => setDraft(null)}
                >
                  {t("cancel")}
                </button>
              </div>
            </form>
          )}
          {failed && (
            <p role="alert" className="text-sm text-red-800">
              {t("failed")}
            </p>
          )}
          {items.map((item) => (
            <div
              key={item.second}
              className="flex flex-wrap items-center gap-x-3 border-t pt-2"
            >
              <button
                type="button"
                onClick={() => jump(item.second)}
                className="flex min-h-11 items-center gap-2 font-semibold tabular-nums hover:underline"
              >
                <Play className="size-4" aria-hidden="true" />
                {timestamp(item.second)}
              </button>
              {!draft && (
                <div className="ml-auto flex">
                  <button
                    type="button"
                    className="grid size-11 place-items-center"
                    aria-label={`${t("edit")} ${timestamp(item.second)}`}
                    onClick={() => startNote(item)}
                  >
                    <Pencil className="size-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="grid size-11 place-items-center"
                    aria-label={`${t("remove")} ${timestamp(item.second)}`}
                    onClick={() => {
                      if (window.confirm(t("confirm")))
                        update((current) =>
                          current.filter((note) => note.second !== item.second),
                        );
                    }}
                  >
                    <Trash2 className="size-4" aria-hidden="true" />
                  </button>
                </div>
              )}
              {item.text && (
                <p className="w-full whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
                  {item.text}
                </p>
              )}
            </div>
          ))}
          <p className="text-xs text-muted-foreground">{t("local")}</p>
        </div>
      )}
    </section>
  );
}
