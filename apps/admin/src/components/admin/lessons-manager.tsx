"use client";

import { isDefinedError } from "@orpc/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardContent,
  Input,
  Label,
  Switch,
  Textarea,
  toast,
} from "@thestariva/ui";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { orpc } from "~/orpc/react";
import {
  AudioTracksManager,
  type LessonAudioTrackItem,
} from "./audio-tracks-manager";
import {
  type LessonSubtitleTrackItem,
  SubtitleTracksManager,
} from "./subtitle-tracks-manager";
import { VideoUpload } from "./video-upload";

export interface LessonItem {
  id: string;
  title: string;
  description: string;
  sortOrder: number;
  free: boolean;
  translations: Partial<
    Record<"fr" | "es" | "ru" | "de", { title?: string; description?: string }>
  >;
  videoStatus: "none" | "uploading" | "processing" | "ready" | "failed";
  videoError: string | null;
  durationSec: number | null;
  fileSizeBytes: number | null;
  audioTracks: LessonAudioTrackItem[];
  subtitleTracks: LessonSubtitleTrackItem[];
  subtitleVideoVersion: string | null;
}

const STATUS_LABELS: Record<LessonItem["videoStatus"], string> = {
  none: "HLS не создан",
  uploading: "видео загружается",
  processing: "HLS обрабатывается",
  ready: "HLS готов",
  failed: "HLS: ошибка",
};

const STATUS_VARIANTS: Record<
  LessonItem["videoStatus"],
  "secondary" | "default" | "destructive" | "outline"
> = {
  none: "outline",
  uploading: "secondary",
  processing: "secondary",
  ready: "default",
  failed: "destructive",
};

function formatDuration(sec: number | null): string | null {
  if (!sec) return null;
  const minutes = Math.floor(sec / 60);
  const seconds = sec % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function formatSize(bytes: number | null): string | null {
  if (!bytes) return null;
  return `${(bytes / 1024 / 1024 / 1024).toFixed(2)} ГБ`;
}

/**
 * Lesson list of one masterclass: add, rename, reorder (up/down), delete,
 * and the video upload widget per lesson. All state lives server-side; the
 * parent re-renders through react-query invalidation + router.refresh().
 */
export function LessonsManager({
  masterclassId,
  lessons,
}: {
  masterclassId: string;
  lessons: LessonItem[];
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [newTitle, setNewTitle] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editTitleFr, setEditTitleFr] = useState("");
  const [editTitleEs, setEditTitleEs] = useState("");
  const [editTitleRu, setEditTitleRu] = useState("");
  const [editTitleDe, setEditTitleDe] = useState("");
  const [editFree, setEditFree] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LessonItem | null>(null);
  const [retryTarget, setRetryTarget] = useState<LessonItem | null>(null);

  const invalidate = useCallback(async () => {
    await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
    // Lesson data is server-rendered into this page — refresh the RSC payload.
    router.refresh();
  }, [queryClient, router]);

  const create = useMutation({
    ...orpc.admin.lessons.create.mutationOptions(),
    onSuccess: async () => {
      setNewTitle("");
      await invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const update = useMutation({
    ...orpc.admin.lessons.update.mutationOptions(),
    onSuccess: async () => {
      setEditingId(null);
      await invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const deleteLesson = useMutation({
    ...orpc.admin.lessons.delete.mutationOptions(),
    onSuccess: async () => {
      setDeleteTarget(null);
      await invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const retryTranscode = useMutation({
    ...orpc.admin.lessons.retryTranscode.mutationOptions(),
    onSuccess: async () => {
      toast.success("Обработка HLS поставлена в очередь заново");
      await invalidate();
    },
    onError: (e) => toast.error(e.message),
  });

  const reorder = useMutation({
    ...orpc.admin.lessons.reorder.mutationOptions(),
    onSuccess: invalidate,
    onError: async (e) => {
      if (isDefinedError(e) && e.code === "BAD_REQUEST") {
        await invalidate();
        toast.error(
          "Список уроков изменился. Он был обновлён — попробуйте изменить порядок ещё раз.",
        );
        return;
      }
      toast.error(e.message);
    },
  });

  useEffect(() => {
    if (!lessons.some((lesson) => lesson.videoStatus === "processing")) {
      return;
    }

    const interval = setInterval(() => {
      void invalidate();
    }, 3000);
    return () => clearInterval(interval);
  }, [lessons, invalidate]);

  function move(index: number, direction: -1 | 1) {
    const ids = lessons.map((l) => l.id);
    const target = index + direction;
    if (target < 0 || target >= ids.length) return;
    const current = ids[index];
    const targetId = ids[target];
    if (!current || !targetId) return;
    ids[index] = targetId;
    ids[target] = current;
    reorder.mutate({ masterclassId, lessonIds: ids });
  }

  return (
    <div className="space-y-3">
      {lessons.map((lesson, index) => (
        <Card
          key={lesson.id}
          id={`lesson-${lesson.id}`}
          className="scroll-mt-20"
        >
          <CardContent className="space-y-3 p-4">
            {editingId === lesson.id ? (
              <form
                className="space-y-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  const translations: LessonItem["translations"] = {};
                  if (editTitleFr.trim()) {
                    translations.fr = { title: editTitleFr.trim() };
                  }
                  if (editTitleEs.trim()) {
                    translations.es = { title: editTitleEs.trim() };
                  }
                  if (editTitleRu.trim()) {
                    translations.ru = { title: editTitleRu.trim() };
                  }
                  if (editTitleDe.trim()) {
                    translations.de = { title: editTitleDe.trim() };
                  }
                  update.mutate({
                    id: lesson.id,
                    title: editTitle,
                    description: editDescription,
                    free: editFree,
                    translations,
                  });
                }}
              >
                <Input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="Название урока (англ.)"
                  required
                />
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <Input
                    value={editTitleFr}
                    onChange={(e) => setEditTitleFr(e.target.value)}
                    placeholder="Название (фр., необязательно)"
                  />
                  <Input
                    value={editTitleEs}
                    onChange={(e) => setEditTitleEs(e.target.value)}
                    placeholder="Название (исп., необязательно)"
                  />
                  <Input
                    value={editTitleRu}
                    onChange={(e) => setEditTitleRu(e.target.value)}
                    placeholder="Название (рус., необязательно)"
                  />
                  <Input
                    value={editTitleDe}
                    onChange={(e) => setEditTitleDe(e.target.value)}
                    placeholder="Название (нем., необязательно)"
                  />
                </div>
                <Textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Описание (необязательно)"
                  rows={2}
                />
                <div className="flex items-center gap-2">
                  <Switch
                    id={`free-${lesson.id}`}
                    checked={editFree}
                    onCheckedChange={setEditFree}
                  />
                  <Label htmlFor={`free-${lesson.id}`}>
                    Бесплатный просмотр
                  </Label>
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={update.isPending}>
                    Сохранить
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingId(null)}
                  >
                    Отмена
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground text-sm">
                      {index + 1}.
                    </span>
                    <button
                      type="button"
                      className="truncate font-medium text-left hover:underline"
                      onClick={() => {
                        setEditingId(lesson.id);
                        setEditTitle(lesson.title);
                        setEditDescription(lesson.description);
                        setEditTitleFr(lesson.translations.fr?.title ?? "");
                        setEditTitleEs(lesson.translations.es?.title ?? "");
                        setEditTitleRu(lesson.translations.ru?.title ?? "");
                        setEditTitleDe(lesson.translations.de?.title ?? "");
                        setEditFree(lesson.free);
                      }}
                    >
                      {lesson.title}
                    </button>
                    <Badge variant={STATUS_VARIANTS[lesson.videoStatus]}>
                      {STATUS_LABELS[lesson.videoStatus]}
                    </Badge>
                    {lesson.free && <Badge variant="outline">бесплатный</Badge>}
                  </div>
                  <p className="text-muted-foreground text-xs">
                    {[
                      formatDuration(lesson.durationSec),
                      formatSize(lesson.fileSizeBytes),
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                  {lesson.videoStatus === "failed" && lesson.videoError ? (
                    <details className="mt-2 max-w-3xl rounded-md border border-destructive/30 bg-destructive/5 px-3 py-2 text-xs text-destructive">
                      <summary className="cursor-pointer font-medium">
                        Причина ошибки HLS
                      </summary>
                      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap font-sans">
                        {lesson.videoError}
                      </pre>
                    </details>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={index === 0 || reorder.isPending}
                    aria-label={`Переместить урок «${lesson.title}» выше`}
                    onClick={() => move(index, -1)}
                  >
                    <ChevronUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={index === lessons.length - 1 || reorder.isPending}
                    aria-label={`Переместить урок «${lesson.title}» ниже`}
                    onClick={() => move(index, 1)}
                  >
                    <ChevronDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={deleteLesson.isPending}
                    aria-label={`Удалить урок «${lesson.title}»`}
                    onClick={() => setDeleteTarget(lesson)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {lesson.videoStatus !== "uploading" && (
                <VideoUpload lessonId={lesson.id} />
              )}
              {(lesson.videoStatus === "failed" ||
                lesson.videoStatus === "processing") && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={retryTranscode.isPending}
                  onClick={() => setRetryTarget(lesson)}
                >
                  Перезапустить HLS
                </Button>
              )}
            </div>
            <AudioTracksManager
              lessonId={lesson.id}
              videoStatus={lesson.videoStatus}
              tracks={lesson.audioTracks}
            />
            <SubtitleTracksManager
              lessonId={lesson.id}
              videoVersion={lesson.subtitleVideoVersion}
              tracks={lesson.subtitleTracks}
            />
          </CardContent>
        </Card>
      ))}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!newTitle.trim()) return;
          create.mutate({ masterclassId, title: newTitle.trim() });
        }}
      >
        <Input
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          placeholder="Название нового урока"
        />
        <Button type="submit" disabled={create.isPending || !newTitle.trim()}>
          Добавить урок
        </Button>
      </form>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить урок?</AlertDialogTitle>
            <AlertDialogDescription>
              Урок «{deleteTarget?.title}» будет удалён. Это действие нельзя
              отменить.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteLesson.isPending}
              onClick={() => {
                if (deleteTarget) deleteLesson.mutate({ id: deleteTarget.id });
              }}
            >
              Удалить
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={retryTarget !== null}
        onOpenChange={(open) => {
          if (!open) setRetryTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Перезапустить обработку HLS?</AlertDialogTitle>
            <AlertDialogDescription>
              Текущая попытка обработки урока «{retryTarget?.title}» будет
              отменена.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <Button
              disabled={retryTranscode.isPending}
              onClick={() => {
                if (retryTarget) {
                  retryTranscode.mutate({ lessonId: retryTarget.id });
                }
                setRetryTarget(null);
              }}
            >
              Перезапустить
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
