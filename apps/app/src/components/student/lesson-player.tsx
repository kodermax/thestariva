"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Skeleton, toast } from "@thestariva/ui";
import type { MediaAudioTrack } from "@videojs/react";
import { I18nProvider } from "@videojs/react/i18n";
import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";
import { usePlayer, Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef } from "react";
import { orpc } from "~/orpc/react";

import "@videojs/react/video/skin.css";

function baseLanguage(language: string): string {
  return language.toLowerCase().split("-")[0] ?? language.toLowerCase();
}

function choosePreferredTrack(
  tracks: MediaAudioTrack[],
  preferredLanguage: string,
): MediaAudioTrack | undefined {
  const preferred = preferredLanguage.toLowerCase();
  return (
    tracks.find((track) => track.language.toLowerCase() === preferred) ??
    tracks.find(
      (track) => baseLanguage(track.language) === baseLanguage(preferred),
    ) ??
    tracks.find((track) => baseLanguage(track.language) === "en") ??
    tracks.find((track) => track.enabled) ??
    tracks[0]
  );
}

function storedAudioLanguage(): string | null {
  try {
    return window.localStorage.getItem("preferredAudioLanguage");
  } catch {
    return null;
  }
}

function rememberAudioLanguage(language: string) {
  try {
    window.localStorage.setItem("preferredAudioLanguage", language);
  } catch {
    // Private browsing may reject localStorage; track switching still works.
  }
}

function storedSubtitleLanguage(): string | null {
  try {
    return window.localStorage.getItem("preferredSubtitleLanguage");
  } catch {
    return null;
  }
}

function rememberSubtitleLanguage(language: string) {
  try {
    window.localStorage.setItem("preferredSubtitleLanguage", language);
  } catch {
    // Private browsing may reject localStorage; subtitle switching still works.
  }
}

/**
 * Restores the preferred audio/subtitle language once the track lists arrive,
 * then saves later user selections. Follows the restore-then-save pattern from
 * the Video.js user-preferences guide: restoration runs once per source, so a
 * repeated restore cannot override a selection the user already made.
 */
function TrackPreferences({
  preferredAudioLanguage,
}: {
  preferredAudioLanguage: string;
}) {
  const store = usePlayer();
  const audioTrackList = usePlayer((s) => s.audioTrackList);
  const textTrackList = usePlayer((s) => s.textTrackList);
  const restoredAudio = useRef(false);
  const restoredSubtitles = useRef(false);
  const lastAudioTrackId = useRef<string | null>(null);
  const lastSubtitleSelection = useRef<string | null>(null);

  useEffect(() => {
    if (!audioTrackList?.length) return;

    if (!restoredAudio.current) {
      restoredAudio.current = true;
      const preferred = choosePreferredTrack(
        audioTrackList,
        storedAudioLanguage() ?? preferredAudioLanguage,
      );
      if (preferred && !preferred.enabled) {
        store.selectAudioTrack(preferred.id);
        lastAudioTrackId.current = preferred.id;
      } else {
        lastAudioTrackId.current =
          audioTrackList.find((track) => track.enabled)?.id ?? null;
      }
      return;
    }

    const enabled = audioTrackList.find((track) => track.enabled);
    if (!enabled || enabled.id === lastAudioTrackId.current) return;
    lastAudioTrackId.current = enabled.id;
    if (enabled.language) rememberAudioLanguage(enabled.language);
  }, [store, audioTrackList, preferredAudioLanguage]);

  useEffect(() => {
    const subtitles = (textTrackList ?? []).filter(
      (track) => track.kind === "subtitles" || track.kind === "captions",
    );
    if (!subtitles.length) return;

    const showing = subtitles.find((track) => track.mode === "showing");
    const selection = showing ? showing.language : "off";

    if (!restoredSubtitles.current) {
      restoredSubtitles.current = true;
      lastSubtitleSelection.current = selection;

      const saved = storedSubtitleLanguage();
      const desired = saved
        ? (subtitles.find((track) => track.language === saved) ??
          subtitles.find(
            (track) => baseLanguage(track.language) === baseLanguage(saved),
          ))
        : undefined;
      if (saved && (desired || saved === "off")) {
        store.selectSubtitlesTrack(desired?.id ?? null);
      }
      return;
    }

    if (selection === lastSubtitleSelection.current) return;
    lastSubtitleSelection.current = selection;
    rememberSubtitleLanguage(selection);
  }, [store, textTrackList]);

  return null;
}

type PlaybackData = NonNullable<ReturnType<typeof usePlaybackData>["data"]>;

function usePlaybackData(lessonId: string) {
  return useQuery({
    ...orpc.masterclass.playback.queryOptions({ input: { lessonId } }),
    // A focus-triggered refetch would mint a fresh token and reload the
    // player, resetting the current playback position.
    refetchOnWindowFocus: false,
  });
}

function LessonMedia({
  playbackData,
  videoRef,
}: {
  playbackData: PlaybackData;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}) {
  const tracks = (playbackData.subtitles ?? []).map((track) => (
    <track
      key={track.id}
      kind="subtitles"
      src={track.url}
      srcLang={track.language}
      label={track.label}
    />
  ));

  if (playbackData.kind === "hls") {
    return (
      <HlsJsVideo
        ref={videoRef}
        source={{
          src: playbackData.url,
          // The proxied manifest URL carries a token query string; say what it
          // is explicitly so the hls.js engine picks it up.
          type: "application/vnd.apple.mpegurl",
        }}
        playsInline
        preload="metadata"
      >
        {tracks}
      </HlsJsVideo>
    );
  }

  return (
    <Video ref={videoRef} src={playbackData.url} playsInline preload="metadata">
      {tracks}
    </Video>
  );
}

export function LessonPlayer({
  lessonId,
  initialPositionSec,
}: {
  lessonId: string;
  initialPositionSec: number;
}) {
  const t = useTranslations("Student.watch");
  const locale = useLocale();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playback = usePlaybackData(lessonId);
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
    return <Skeleton className="aspect-video w-full rounded-3xl bg-white/10" />;
  }

  if (!playbackData) {
    return (
      <div className="flex aspect-video w-full items-center justify-center rounded-3xl bg-white/8 p-6 text-center text-sm text-white/70">
        {t("videoUnavailable")}
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl">
      <I18nProvider locale={locale}>
        <VideoPlayer>
          <VideoSkin className="aspect-video w-full">
            <LessonMedia playbackData={playbackData} videoRef={videoRef} />
          </VideoSkin>
          <TrackPreferences
            key={playbackData.url}
            preferredAudioLanguage={
              playbackData.kind === "hls"
                ? playbackData.preferredAudioLanguage
                : "en"
            }
          />
        </VideoPlayer>
      </I18nProvider>
    </div>
  );
}
