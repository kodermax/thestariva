"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Skeleton, toast } from "@thestariva/ui";
import { useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { orpc } from "~/orpc/react";

export function LessonPlayer({
  lessonId,
  initialPositionSec,
}: {
  lessonId: string;
  initialPositionSec: number;
}) {
  const t = useTranslations("Student.watch");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playback = useQuery({
    ...orpc.masterclass.playback.queryOptions({ input: { lessonId } }),
    // A focus-triggered refetch would mint a fresh token and reload the
    // player, resetting the current playback position.
    refetchOnWindowFocus: false,
  });
  const progress = useMutation({
    ...orpc.masterclass.updateProgress.mutationOptions(),
    // Serialize saves: reports fire on pause/ended/interval and must not
    // overtake each other, or an older position could win the race.
    scope: { id: "lesson-progress" },
    onError: () => toast.error(t("progressSaveFailed")),
  });
  const mutateProgressRef = useRef(progress.mutate);
  const playbackData = playback.data;

  useEffect(() => {
    mutateProgressRef.current = progress.mutate;
  }, [progress.mutate]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playbackData || playbackData.kind !== "hls") return;
    const source = playbackData.url;

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      video.src = source;
      return;
    }

    void import("hls.js").then(({ default: Hls }) => {
      if (cancelled || !videoRef.current) return;
      if (!Hls.isSupported()) return;
      const hls = new Hls({ enableWorker: true });
      hls.loadSource(source);
      hls.attachMedia(videoRef.current);
      cleanup = () => hls.destroy();
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [playbackData]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !playbackData) return;

    const report = (completed = false) => {
      const positionSec = Math.floor(video.currentTime);
      if (positionSec <= 0 && !completed) return;
      mutateProgressRef.current({
        lessonId,
        positionSec,
        durationSec: Math.floor(video.duration || 0) || undefined,
        completed,
      });
    };
    const restore = () => {
      if (
        initialPositionSec > 5 &&
        Number.isFinite(video.duration) &&
        initialPositionSec < video.duration - 10
      ) {
        video.currentTime = initialPositionSec;
      }
    };
    const ended = () => report(true);
    const paused = () => report();
    const interval = window.setInterval(() => {
      if (!video.paused) report();
    }, 10_000);

    video.addEventListener("loadedmetadata", restore, { once: true });
    video.addEventListener("pause", paused);
    video.addEventListener("ended", ended, { once: true });
    return () => {
      window.clearInterval(interval);
      video.removeEventListener("pause", paused);
      video.removeEventListener("ended", ended);
      report();
    };
  }, [lessonId, playbackData, initialPositionSec]);

  if (playback.isPending) {
    return (
      <Skeleton className="aspect-video w-full rounded-[1.5rem] bg-white/10" />
    );
  }

  if (!playbackData) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-[1.5rem] bg-white/8 p-6 text-center text-sm text-white/70">
        {t("videoUnavailable")}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[1.5rem] border border-white/10 bg-black shadow-2xl">
      {/* biome-ignore lint/a11y/useMediaCaption: imported lesson videos do not have caption tracks yet */}
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        className="aspect-video w-full"
        src={playbackData.kind === "mp4" ? playbackData.url : undefined}
      />
      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2 text-xs text-white/55">
        <span>{playbackData.masterclassTitle}</span>
        <span>{t("progressSaved")}</span>
      </div>
    </div>
  );
}
