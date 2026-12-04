"use client";

import { Button, Progress, toast } from "@acme/ui";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { useRouter } from "~/i18n/navigation";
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

export function VideoUpload({
  lessonId,
  onUploaded,
}: {
  lessonId: string;
  onUploaded?: () => void;
}) {
  const [phase, setPhase] = useState<Phase>({ state: "idle" });
  const cancelRef = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const queryClient = useQueryClient();
  const router = useRouter();

  const start = useMutation(orpc.admin.uploads.start.mutationOptions());
  const signPart = useMutation(orpc.admin.uploads.signPart.mutationOptions());
  const complete = useMutation(orpc.admin.uploads.complete.mutationOptions());
  const abort = useMutation(orpc.admin.uploads.abort.mutationOptions());

  async function putWithRetry(url: string, body: Blob): Promise<string> {
    let lastError: unknown;
    for (let attempt = 0; attempt < PART_RETRIES; attempt++) {
      if (cancelRef.current) throw new Error("cancelled");
      try {
        const res = await fetch(url, { method: "PUT", body });
        if (!res.ok) throw new Error(`Part upload failed: HTTP ${res.status}`);
        const etag = res.headers.get("etag")?.replaceAll('"', "");
        if (!etag) {
          throw new Error(
            "Part upload returned no ETag — check the R2 bucket CORS policy exposes ETag",
          );
        }
        return etag;
      } catch (error) {
        lastError = error;
      }
    }
    throw lastError instanceof Error
      ? lastError
      : new Error("Part upload failed");
  }

  async function uploadFile(file: File) {
    cancelRef.current = false;
    setPhase({ state: "uploading", progress: 0, fileName: file.name });

    const { uploadId } = await start.mutateAsync({
      lessonId,
      contentType: file.type || "video/mp4",
      fileSizeBytes: file.size,
    });

    try {
      const partCount = Math.ceil(file.size / PART_SIZE);
      const queue = Array.from({ length: partCount }, (_, i) => i + 1);
      const parts: UploadPart[] = [];
      let uploadedBytes = 0;

      const worker = async () => {
        for (;;) {
          const partNumber = queue.shift();
          if (partNumber === undefined || cancelRef.current) return;

          const { url } = await signPart.mutateAsync({
            lessonId,
            uploadId,
            partNumber,
          });
          const begin = (partNumber - 1) * PART_SIZE;
          const blob = file.slice(begin, begin + PART_SIZE);
          const etag = await putWithRetry(url, blob);

          parts.push({ partNumber, etag });
          uploadedBytes += blob.size;
          const progress = Math.round((uploadedBytes / file.size) * 100);
          setPhase({ state: "uploading", progress, fileName: file.name });
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, partCount) }, worker),
      );
      if (cancelRef.current) throw new Error("cancelled");

      setPhase({ state: "completing" });
      await complete.mutateAsync({
        lessonId,
        uploadId,
        parts: parts.sort((a, b) => a.partNumber - b.partNumber),
      });

      toast.success("Видео загружено, транскодирование началось");
      await queryClient.invalidateQueries({ queryKey: orpc.admin.key() });
      router.refresh();
      onUploaded?.();
    } catch (error) {
      if ((error as Error).message === "cancelled") {
        await abort.mutateAsync({ lessonId, uploadId }).catch(() => {});
      } else {
        toast.error(
          error instanceof Error ? error.message : "Ошибка загрузки видео",
        );
      }
      throw error;
    } finally {
      setPhase({ state: "idle" });
      if (fileInputRef.current) fileInputRef.current.value = "";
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
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => fileInputRef.current?.click()}
        >
          Загрузить видео
        </Button>
      ) : (
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Progress
              value={phase.state === "completing" ? 100 : phase.progress}
              className="h-2 flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                cancelRef.current = true;
              }}
            >
              Отмена
            </Button>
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
