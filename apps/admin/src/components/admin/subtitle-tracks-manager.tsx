"use client";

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
  toast,
} from "@thestariva/ui";
import { RotateCcw, Trash2, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { orpc } from "~/orpc/react";

export interface LessonSubtitleTrackItem {
  id: string;
  language: string;
  videoVersion: string;
  status: "uploading" | "processing" | "ready" | "failed";
  error: string | null;
}

const LANGUAGE_OPTIONS = [
  { value: "ru", label: "Русские" },
  { value: "en", label: "Английские" },
  { value: "fr", label: "Французские" },
  { value: "es", label: "Испанские" },
  { value: "de", label: "Немецкие" },
  { value: "pt", label: "Португальские" },
  { value: "it", label: "Итальянские" },
];

const STATUS_LABELS: Record<LessonSubtitleTrackItem["status"], string> = {
  uploading: "загружаются",
  processing: "проверяются",
  ready: "готовы",
  failed: "ошибка",
};

const STATUS_VARIANTS: Record<
  LessonSubtitleTrackItem["status"],
  "secondary" | "default" | "destructive" | "outline"
> = {
  uploading: "secondary",
  processing: "secondary",
  ready: "default",
  failed: "destructive",
};

function languageLabel(language: string) {
  return (
    LANGUAGE_OPTIONS.find((option) => option.value === language)?.label ??
    language
  );
}

export function SubtitleTracksManager({
  lessonId,
  videoVersion,
  tracks,
}: {
  lessonId: string;
  videoVersion: string | null;
  tracks: LessonSubtitleTrackItem[];
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [language, setLanguage] = useState("ru");
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] =
    useState<LessonSubtitleTrackItem | null>(null);

  const start = useMutation(orpc.admin.subtitleTracks.start.mutationOptions());
  const complete = useMutation(
    orpc.admin.subtitleTracks.complete.mutationOptions(),
  );
  const retry = useMutation(orpc.admin.subtitleTracks.retry.mutationOptions());
  const deleteTrack = useMutation(
    orpc.admin.subtitleTracks.delete.mutationOptions(),
  );

  async function invalidate() {
    await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
    router.refresh();
  }

  async function uploadFile(file: File) {
    const lowerName = file.name.toLowerCase();
    const format = lowerName.endsWith(".srt")
      ? ("srt" as const)
      : lowerName.endsWith(".vtt")
        ? ("vtt" as const)
        : null;
    if (!format) {
      toast.error("Нужен файл .srt или .vtt");
      return;
    }
    if (!videoVersion) {
      toast.error("Сначала загрузите видео");
      return;
    }

    setUploading(true);
    try {
      const contentType = file.type || "text/plain";
      const started = await start.mutateAsync({
        lessonId,
        expectedVideoVersion: videoVersion,
        language: effectiveLanguage,
        format,
        contentType,
        fileSizeBytes: file.size,
      });
      try {
        const response = await fetch(started.uploadUrl, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": contentType },
        });
        if (!response.ok) {
          throw new Error(
            `Не удалось загрузить субтитры: HTTP ${response.status}`,
          );
        }
      } catch (error) {
        try {
          await deleteTrack.mutateAsync({
            lessonId,
            trackId: started.track.id,
          });
        } catch {
          // The incomplete row remains visible and can be deleted manually.
        }
        throw error;
      }
      await complete.mutateAsync({ lessonId, trackId: started.track.id });
      toast.success("Субтитры загружены");
      await invalidate();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Ошибка загрузки субтитров",
      );
      await invalidate();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const currentTracks = tracks.filter(
    (track) => !videoVersion || track.videoVersion === videoVersion,
  );
  const usedLanguages = new Set(currentTracks.map((track) => track.language));
  const availableLanguages = LANGUAGE_OPTIONS.filter(
    (option) => !usedLanguages.has(option.value),
  );
  const effectiveLanguage = availableLanguages.some(
    (option) => option.value === language,
  )
    ? language
    : (availableLanguages[0]?.value ?? language);

  return (
    <div className="space-y-2 rounded-lg border border-dashed p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium text-sm">Субтитры</p>
          <p className="text-muted-foreground text-xs">
            Файлы SRT автоматически конвертируются в WebVTT. Зрители могут
            включить или выключить их в плеере.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Язык новых субтитров"
            className="h-8 rounded-md border bg-background px-2 text-sm"
            value={effectiveLanguage}
            onChange={(event) => setLanguage(event.target.value)}
            disabled={uploading || !videoVersion}
          >
            {availableLanguages.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <input
            ref={fileInputRef}
            type="file"
            accept=".srt,.vtt,text/plain,text/vtt"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void uploadFile(file);
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={
              uploading || !videoVersion || availableLanguages.length === 0
            }
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-4" />
            {uploading ? "Загружаем…" : "Добавить субтитры"}
          </Button>
        </div>
      </div>

      <div className="space-y-1">
        {tracks.map((track) => {
          const outdated = videoVersion !== track.videoVersion;
          return (
            <div key={track.id} className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>{languageLabel(track.language)}</span>
                <Badge variant={STATUS_VARIANTS[track.status]}>
                  {outdated ? "старая версия" : STATUS_LABELS[track.status]}
                </Badge>
                {track.status === "failed" && !outdated && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    disabled={retry.isPending}
                    onClick={async () => {
                      try {
                        await retry.mutateAsync({
                          lessonId,
                          trackId: track.id,
                        });
                        toast.success("Повторная проверка завершена");
                      } catch (error) {
                        toast.error(
                          error instanceof Error
                            ? error.message
                            : "Ошибка повторной проверки",
                        );
                      }
                      await invalidate();
                    }}
                  >
                    <RotateCcw className="size-4" />
                    Повторить
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  disabled={deleteTrack.isPending}
                  aria-label={`Удалить субтитры ${languageLabel(track.language)}`}
                  onClick={() => setDeleteTarget(track)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>

              {track.error && (
                <p className="text-destructive text-xs">{track.error}</p>
              )}
            </div>
          );
        })}
      </div>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить эти субтитры?</AlertDialogTitle>
            <AlertDialogDescription>
              Субтитры «
              {deleteTarget ? languageLabel(deleteTarget.language) : ""}» будут
              удалены. Это действие нельзя отменить.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteTrack.isPending}
              onClick={async () => {
                if (!deleteTarget) return;
                try {
                  await deleteTrack.mutateAsync({
                    lessonId,
                    trackId: deleteTarget.id,
                  });
                  toast.success("Субтитры удалены");
                } catch (error) {
                  toast.error(
                    error instanceof Error ? error.message : "Ошибка удаления",
                  );
                }
                setDeleteTarget(null);
                await invalidate();
              }}
            >
              Удалить
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
