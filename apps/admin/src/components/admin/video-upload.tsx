"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button, Progress, toast } from "@thestariva/ui";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { orpc } from "~/orpc/react";

/**
 * Multipart direct-to-R2 upload of a lesson video.
 *
 * Files can be several GB, so nothing goes through the app server: it only
 * presigns parts, the browser PUTs straight to R2 with limited concurrency,
 * then the object is assembled and the HLS transcode is queued.
 *
 * Operational note: the R2 bucket needs a CORS policy allowing PUT from the
 * app origin and exposing the ETag header — otherwise the browser blocks
 * both the part upload and reading the etag required to complete it.
 */

const PART_SIZE = 32 * 1024 * 1024; // 32 MiB — 64 parts for a 2 GiB file
const CONCURRENCY = 4;
const PART_RETRIES = 3;

type Phase =
  | { state: "idle" }
  | { state: "uploading"; progress: number; fileName: string }
  | { state: "completing" };

interface UploadPart {
  partNumber: number;
  etag: string;
}

interface UploadSession {
  cancelled: boolean;
  completing: boolean;
  completed: boolean;
  failed: boolean;
  controller: AbortController;
}

class UploadCancelledError extends Error {
  constructor() {
    super("cancelled");
  }
}

export function VideoUpload({
  lessonId,
  onUploaded,
}: {
  lessonId: string;
  onUploaded?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>({ state: "idle" });
  const activeUploadRef = useRef<UploadSession | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const router = useRouter();

  const start = useMutation(orpc.admin.uploads.start.mutationOptions());
  const signPart = useMutation(orpc.admin.uploads.signPart.mutationOptions());
  const complete = useMutation(orpc.admin.uploads.complete.mutationOptions());
  const abort = useMutation(orpc.admin.uploads.abort.mutationOptions());

  async function putWithRetry(
    url: string,
    body: Blob,
    session: UploadSession,
  ): Promise<string> {
    let lastError: unknown;
    for (let attempt = 0; attempt < PART_RETRIES; attempt++) {
      if (session.cancelled) throw new UploadCancelledError();
      if (session.failed) throw new Error("Загрузка уже завершилась ошибкой");
      try {
        const res = await fetch(url, {
          method: "PUT",
          body,
          signal: session.controller.signal,
        });
        if (!res.ok) {
          throw new Error(
            `Не удалось загрузить часть файла: HTTP ${res.status}`,
          );
        }
        const etag = res.headers.get("etag")?.replaceAll('"', "");
        if (!etag) {
          throw new Error(
            "Загрузка части файла не вернула ETag — проверьте, что CORS-политика бакета R2 раскрывает заголовок ETag",
          );
        }
        return etag;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("Не удалось загрузить часть файла");
  }

  async function uploadFile(file: File) {
    const session: UploadSession = {
      cancelled: false,
      completing: false,
      completed: false,
      failed: false,
      controller: new AbortController(),
    };
    activeUploadRef.current = session;
    setPhase({ state: "uploading", progress: 0, fileName: file.name });

    const isActive = () => activeUploadRef.current === session;
    let uploadId: string | null = null;

    try {
      const started = await start.mutateAsync({
        lessonId,
        contentType: file.type || "video/mp4",
        fileSizeBytes: file.size,
      });
      const activeUploadId = started.uploadId;
      uploadId = activeUploadId;

      const partCount = Math.ceil(file.size / PART_SIZE);
      const queue = Array.from({ length: partCount }, (_, i) => i + 1);
      const parts: UploadPart[] = [];
      let uploadedBytes = 0;
      let firstError: unknown;

      const worker = async () => {
        for (;;) {
          if (session.cancelled || session.failed) return;
          const partNumber = queue.shift();
          if (partNumber === undefined) return;

          try {
            const { url } = await signPart.mutateAsync({
              lessonId,
              uploadId: activeUploadId,
              partNumber,
            });
            const begin = (partNumber - 1) * PART_SIZE;
            const blob = file.slice(begin, begin + PART_SIZE);
            const etag = await putWithRetry(url, blob, session);

            parts.push({ partNumber, etag });
            uploadedBytes += blob.size;
            const progress = Math.round((uploadedBytes / file.size) * 100);
            if (isActive() && !session.completing) {
              setPhase({ state: "uploading", progress, fileName: file.name });
            }
          } catch (error) {
            if (!session.cancelled) firstError ??= error;
            session.failed = true;
            session.controller.abort();
            return;
          }
        }
      };

      // Workers capture their own errors, so Promise.all waits for every
      // in-flight part instead of rejecting while other workers still upload.
      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, partCount) }, worker),
      );
      if (session.cancelled) throw new UploadCancelledError();
      if (firstError) throw firstError;
      if (parts.length !== partCount) {
        throw new Error("Загрузка частей файла завершилась неполностью");
      }

      session.completing = true;
      if (isActive()) setPhase({ state: "completing" });
      await complete.mutateAsync({
        lessonId,
        uploadId: activeUploadId,
        parts: parts.sort((a, b) => a.partNumber - b.partNumber),
      });
      session.completed = true;

      if (isActive()) {
        toast.success("Видео загружено, HLS поставлен в очередь обработки");
        await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
        router.refresh();
        onUploaded?.();
      }
    } catch (error) {
      if (!(error instanceof UploadCancelledError)) {
        toast.error(
          error instanceof Error ? error.message : "Ошибка загрузки видео",
        );
      }

      // All workers have already stopped at this point. Close the incomplete
      // multipart session and let the server reset the lesson so a retry can
      // start cleanly. Once complete succeeded there is nothing to abort.
      if (uploadId && !session.completed) {
        await abort.mutateAsync({ lessonId, uploadId }).catch(() => {});
      }
      throw error;
    } finally {
      if (isActive()) {
        activeUploadRef.current = null;
        setPhase({ state: "idle" });
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    }
  }

  return (
    <div className="space-y-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void uploadFile(file).catch(() => {});
        }}
      />
      {phase.state === "idle" ? (
        <div className="space-y-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            Загрузить видео
          </Button>
          <p className="text-muted-foreground text-xs">
            Видео должно быть без звука — озвучка добавляется ниже отдельными
            MP3 для каждого языка.
          </p>
        </div>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Progress
              value={phase.state === "completing" ? 100 : phase.progress}
              className="h-2 flex-1"
            />
            {phase.state === "uploading" && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const upload = activeUploadRef.current;
                  if (upload && !upload.completing) {
                    upload.cancelled = true;
                    upload.controller.abort();
                  }
                }}
              >
                Отмена
              </Button>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            {phase.state === "completing"
              ? "Завершение загрузки…"
              : `Загрузка: ${phase.progress}%`}
          </p>
        </div>
      )}
    </div>
  );
}
