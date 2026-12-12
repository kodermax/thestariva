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

export interface LessonAudioTrackItem {
  id: string;
  language: string;
  status: "uploading" | "processing" | "ready" | "failed";
  durationSec: number | null;
  error: string | null;
}

const LANGUAGE_OPTIONS = [
  { value: "ru", label: "Русский" },
  { value: "en", label: "Английский" },
  { value: "fr", label: "Французский" },
  { value: "es", label: "Испанский" },
  { value: "de", label: "Немецкий" },
  { value: "pt", label: "Португальский" },
  { value: "it", label: "Итальянский" },
];

const STATUS_LABELS: Record<LessonAudioTrackItem["status"], string> = {
  uploading: "загружается",
  processing: "кодируется",
  ready: "готово",
  failed: "ошибка",
};

const STATUS_VARIANTS: Record<
  LessonAudioTrackItem["status"],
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

/**
 * Voice-over tracks of one lesson. Lesson videos are uploaded without sound,
 * so every language — Russian included — is a separate MP3 here. MP3s go
 * straight to R2 with a single presigned PUT; the media worker then encodes
 * only the new audio and rewrites the HLS master playlist without touching
 * video segments.
 */
export function AudioTracksManager({
  lessonId,
  videoStatus,
  tracks,
}: {
  lessonId: string;
  videoStatus: "none" | "uploading" | "processing" | "ready" | "failed";
  tracks: LessonAudioTrackItem[];
}) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [language, setLanguage] = useState("ru");
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LessonAudioTrackItem | null>(
    null,
  );

  const start = useMutation(orpc.admin.audioTracks.start.mutationOptions());
  const complete = useMutation(
    orpc.admin.audioTracks.complete.mutationOptions(),
  );
  const deleteTrack = useMutation({
    ...orpc.admin.audioTracks.delete.mutationOptions(),
    onSuccess: async () => {
      toast.success("Аудиодорожка удалена, обновляем плейлист");
      await invalidate();
    },
    onError: (error) => toast.error(error.message),
  });
  const retry = useMutation({
    ...orpc.admin.audioTracks.retry.mutationOptions(),
    onSuccess: async () => {
      toast.success("Повторная обработка дорожки запущена");
      await invalidate();
    },
    onError: (error) => toast.error(error.message),
  });

  async function invalidate() {
    await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
    router.refresh();
  }

  async function uploadFile(file: File) {
    const isMp3 =
      file.type === "audio/mpeg" ||
      file.type === "audio/mp3" ||
      file.name.toLowerCase().endsWith(".mp3");
    if (!isMp3) {
      toast.error("Нужен MP3-файл");
      return;
    }

    setUploading(true);
    try {
      const contentType =
        file.type === "audio/mp3" || file.type === "audio/mpeg"
          ? file.type
          : "audio/mpeg";
      const started = await start.mutateAsync({
        lessonId,
        language: effectiveLanguage,
        contentType,
        fileSizeBytes: file.size,
      });

      const response = await fetch(started.uploadUrl, {
        method: "PUT",
        body: file,
        headers: { "Content-Type": contentType },
      });
      if (!response.ok) {
        throw new Error(`Не удалось загрузить MP3: HTTP ${response.status}`);
      }

      const completed = await complete.mutateAsync({
        lessonId,
        trackId: started.track.id,
      });
      toast.success(
        completed.rebuildState === "waiting-for-video"
          ? "Аудиодорожка загружена и будет обработана после загрузки видео"
          : "Аудиодорожка загружена, кодирование началось",
      );
      await invalidate();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Ошибка загрузки MP3",
      );
      await invalidate();
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  const usedLanguages = new Set(tracks.map((track) => track.language));
  const availableLanguages = LANGUAGE_OPTIONS.filter(
    (option) => !usedLanguages.has(option.value),
  );
  const selectedLanguageAvailable = availableLanguages.some(
    (option) => option.value === language,
  );
  const effectiveLanguage = selectedLanguageAvailable
    ? language
    : (availableLanguages[0]?.value ?? language);

  return (
    <div className="space-y-2 rounded-lg border border-dashed p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-medium text-sm">Языки озвучки</p>
          <p className="text-muted-foreground text-xs">
            Видео загружается без звука — озвучка каждого языка добавляется
            здесь отдельным MP3. Без выбора языка зрители слышат английскую,
            если она загружена.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            aria-label="Язык новой аудиодорожки"
            className="h-8 rounded-md border bg-background px-2 text-sm"
            value={effectiveLanguage}
            onChange={(event) => setLanguage(event.target.value)}
            disabled={uploading || availableLanguages.length === 0}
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
            accept=".mp3,audio/mpeg,audio/mp3"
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
              uploading || !effectiveLanguage || availableLanguages.length === 0
            }
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload className="size-4" />
            {uploading ? "Загружаем…" : "Добавить MP3"}
          </Button>
        </div>
      </div>

      <div className="space-y-1">
        {tracks.length === 0 && (
          <p className="text-muted-foreground text-xs">
            Дорожек пока нет — если в самом видео тоже нет звука, урок будет
            беззвучным.
          </p>
        )}
        {tracks.map((track) => (
          <div key={track.id} className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span>{languageLabel(track.language)}</span>
              <Badge variant={STATUS_VARIANTS[track.status]}>
                {track.status === "processing" &&
                (videoStatus === "none" || videoStatus === "uploading")
                  ? "ожидает видео"
                  : STATUS_LABELS[track.status]}
              </Badge>
              {track.status === "failed" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={retry.isPending}
                  onClick={() => retry.mutate({ lessonId, trackId: track.id })}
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
                aria-label={`Удалить дорожку ${languageLabel(track.language)}`}
                onClick={() => setDeleteTarget(track)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
            {track.error && (
              <p className="text-destructive text-xs">{track.error}</p>
            )}
          </div>
        ))}
      </div>

      <AlertDialog
        open={deleteTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить аудиодорожку?</AlertDialogTitle>
            <AlertDialogDescription>
              Дорожка «
              {deleteTarget ? languageLabel(deleteTarget.language) : ""}» будет
              удалена. Это действие нельзя отменить.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Отмена</AlertDialogCancel>
            <Button
              variant="destructive"
              disabled={deleteTrack.isPending}
              onClick={() => {
                if (deleteTarget) {
                  deleteTrack.mutate({ lessonId, trackId: deleteTarget.id });
                }
                setDeleteTarget(null);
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
