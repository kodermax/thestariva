"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { Skeleton, toast } from "@thestariva/ui";
import type HlsType from "hls.js";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { orpc } from "~/orpc/react";

interface AudioTrackOption {
  id: string;
  label: string;
  language: string;
  isDefault: boolean;
}

interface NativeAudioTrack {
  id: string;
  label: string;
  language: string;
  enabled: boolean;
}

interface NativeAudioTrackList {
  length: number;
  item(index: number): NativeAudioTrack | null;
  getTrackById(id: string): NativeAudioTrack | null;
  addEventListener?(type: string, listener: () => void): void;
  removeEventListener?(type: string, listener: () => void): void;
}

type NativeVideoElement = HTMLVideoElement & {
  audioTracks?: NativeAudioTrackList;
};

type AudioControl =
  | { kind: "hls"; hls: HlsType }
  | { kind: "native"; video: NativeVideoElement };

function baseLanguage(language: string): string {
  return language.toLowerCase().split("-")[0] ?? language.toLowerCase();
}

function choosePreferredTrack(
  tracks: AudioTrackOption[],
  preferredLanguage: string,
): AudioTrackOption | undefined {
  const preferred = preferredLanguage.toLowerCase();
  return (
    tracks.find((track) => track.language.toLowerCase() === preferred) ??
    tracks.find(
      (track) => baseLanguage(track.language) === baseLanguage(preferred),
    ) ??
    tracks.find((track) => baseLanguage(track.language) === "en") ??
    tracks.find((track) => track.isDefault) ??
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
  const audioControlRef = useRef<AudioControl | null>(null);
  const [audioTrackOptions, setAudioTrackOptions] = useState<
    AudioTrackOption[]
  >([]);
  const [selectedAudioTrack, setSelectedAudioTrack] = useState<string | null>(
    null,
  );
  const [selectedSubtitleLanguage, setSelectedSubtitleLanguage] =
    useState("off");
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
    setAudioTrackOptions([]);
    setSelectedAudioTrack(null);
    audioControlRef.current = null;
    if (!video || !playbackData || playbackData.kind !== "hls") return;
    const source = playbackData.url;
    const preferredLanguage =
      storedAudioLanguage() ?? playbackData.preferredAudioLanguage ?? "en";

    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const publishTracks = (tracks: AudioTrackOption[]) => {
      if (tracks.length === 0) return;
      setAudioTrackOptions(tracks);
      const preferred = choosePreferredTrack(
        tracks,
        storedAudioLanguage() ?? preferredLanguage,
      );
      if (!preferred) return;
      const control = audioControlRef.current;
      if (control?.kind === "hls") {
        control.hls.audioTrack = Number(preferred.id);
      } else if (control?.kind === "native") {
        const list = control.video.audioTracks;
        if (list) {
          for (let index = 0; index < list.length; index += 1) {
            const track = list.item(index);
            if (track) track.enabled = String(index) === preferred.id;
          }
        }
      }
      setSelectedAudioTrack(preferred.id);
    };

    if (video.canPlayType("application/vnd.apple.mpegurl")) {
      const nativeVideo = video as NativeVideoElement;
      video.src = source;
      const publishNativeTracks = () => {
        const list = nativeVideo.audioTracks;
        if (!list || list.length === 0) return;
        audioControlRef.current = { kind: "native", video: nativeVideo };
        const tracks: AudioTrackOption[] = [];
        for (let index = 0; index < list.length; index += 1) {
          const track = list.item(index);
          if (!track) continue;
          tracks.push({
            id: String(index),
            label: track.label || track.language || track.id,
            language: track.language || track.label || track.id,
            isDefault: track.enabled,
          });
        }
        publishTracks(tracks);
      };
      video.addEventListener("loadedmetadata", publishNativeTracks);
      video.addEventListener("durationchange", publishNativeTracks);
      nativeVideo.audioTracks?.addEventListener?.(
        "addtrack",
        publishNativeTracks,
      );
      cleanup = () => {
        video.removeEventListener("loadedmetadata", publishNativeTracks);
        video.removeEventListener("durationchange", publishNativeTracks);
        nativeVideo.audioTracks?.removeEventListener?.(
          "addtrack",
          publishNativeTracks,
        );
      };
      return cleanup;
    }

    void import("hls.js").then(({ default: Hls }) => {
      if (cancelled || !videoRef.current) return;
      if (!Hls.isSupported()) return;
      const hls = new Hls({ enableWorker: true });
      audioControlRef.current = { kind: "hls", hls };
      const publishHlsTracks = () => {
        publishTracks(
          hls.audioTracks.map((track) => ({
            id: String(track.id),
            label: track.name,
            language: track.lang || track.name,
            isDefault: track.default,
          })),
        );
      };
      hls.on(Hls.Events.AUDIO_TRACKS_UPDATED, publishHlsTracks);
      hls.loadSource(source);
      hls.attachMedia(videoRef.current);
      cleanup = () => {
        hls.off(Hls.Events.AUDIO_TRACKS_UPDATED, publishHlsTracks);
        hls.destroy();
      };
    });

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [playbackData]);

  function selectAudioTrack(trackId: string) {
    setSelectedAudioTrack(trackId);
    const control = audioControlRef.current;
    const option = audioTrackOptions.find((track) => track.id === trackId);
    if (option) rememberAudioLanguage(option.language);

    if (control?.kind === "hls") {
      control.hls.audioTrack = Number(trackId);
    } else if (control?.kind === "native") {
      const list = control.video.audioTracks;
      if (!list) return;
      for (let index = 0; index < list.length; index += 1) {
        const track = list.item(index);
        if (track) track.enabled = String(index) === trackId;
      }
    }
  }

  function languageLabel(language: string, fallback: string): string {
    try {
      const displayNames = new Intl.DisplayNames([locale], {
        type: "language",
      });
      const name = displayNames.of(language);
      if (name) return name;
    } catch {
      // Fall back to the server/HLS label below.
    }
    return fallback;
  }

  function audioTrackLabel(track: AudioTrackOption): string {
    return languageLabel(track.language, track.label);
  }

  useEffect(() => {
    const subtitles = playbackData?.subtitles ?? [];
    const stored = storedSubtitleLanguage() ?? "off";
    setSelectedSubtitleLanguage(
      stored === "off" || subtitles.some((track) => track.language === stored)
        ? stored
        : "off",
    );
  }, [playbackData]);

  useEffect(() => {
    const video = videoRef.current;
    const subtitles = playbackData?.subtitles ?? [];
    if (!video) return;
    for (let index = 0; index < video.textTracks.length; index += 1) {
      const textTrack = video.textTracks[index];
      const subtitle = subtitles[index];
      if (!textTrack || !subtitle) continue;
      textTrack.mode =
        subtitle.language === selectedSubtitleLanguage ? "showing" : "disabled";
    }
  }, [playbackData, selectedSubtitleLanguage]);

  useEffect(() => {
    const video = videoRef.current;
    const subtitles = playbackData?.subtitles ?? [];
    if (!video) return;

    let timeout: number | undefined;
    const syncFromTextTracks = () => {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(() => {
        let showingLanguage: string | null = null;
        for (let index = 0; index < video.textTracks.length; index += 1) {
          const textTrack = video.textTracks[index];
          const subtitle = subtitles[index];
          if (textTrack?.mode === "showing" && subtitle) {
            showingLanguage = subtitle.language;
            break;
          }
        }

        if (showingLanguage) {
          if (showingLanguage !== selectedSubtitleLanguage) {
            setSelectedSubtitleLanguage(showingLanguage);
          }
          rememberSubtitleLanguage(showingLanguage);
        } else if (selectedSubtitleLanguage !== "off") {
          setSelectedSubtitleLanguage("off");
          rememberSubtitleLanguage("off");
        }
      }, 0);
    };

    const tracks = video.textTracks;
    tracks.addEventListener("change", syncFromTextTracks);
    tracks.addEventListener("addtrack", syncFromTextTracks);
    tracks.addEventListener("removetrack", syncFromTextTracks);
    return () => {
      window.clearTimeout(timeout);
      tracks.removeEventListener("change", syncFromTextTracks);
      tracks.removeEventListener("addtrack", syncFromTextTracks);
      tracks.removeEventListener("removetrack", syncFromTextTracks);
    };
  }, [playbackData, selectedSubtitleLanguage]);

  function selectSubtitleLanguage(language: string) {
    setSelectedSubtitleLanguage(language);
    rememberSubtitleLanguage(language);
  }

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
      {/* biome-ignore lint/a11y/useMediaCaption: caption tracks are loaded dynamically when available */}
      <video
        ref={videoRef}
        controls
        playsInline
        preload="metadata"
        className="aspect-video w-full"
        src={playbackData.kind === "mp4" ? playbackData.url : undefined}
      >
        {(playbackData.subtitles ?? []).map((track) => (
          <track
            key={track.id}
            kind="subtitles"
            src={track.url}
            srcLang={track.language}
            label={track.label}
          />
        ))}
      </video>
      <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-2 text-xs text-white/55">
        <span className="min-w-0 truncate">
          {playbackData.masterclassTitle}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {audioTrackOptions.length > 1 && (
            <label className="flex items-center gap-2">
              <span>{t("audio")}</span>
              <select
                className="max-w-36 rounded-md border border-white/15 bg-black px-2 py-1 text-white/85"
                value={selectedAudioTrack ?? ""}
                onChange={(event) => selectAudioTrack(event.target.value)}
              >
                {audioTrackOptions.map((track) => (
                  <option key={track.id} value={track.id}>
                    {audioTrackLabel(track)}
                  </option>
                ))}
              </select>
            </label>
          )}
          {(playbackData.subtitles ?? []).length > 0 && (
            <label className="flex items-center gap-2">
              <span>{t("subtitles")}</span>
              <select
                className="max-w-36 rounded-md border border-white/15 bg-black px-2 py-1 text-white/85"
                value={selectedSubtitleLanguage}
                onChange={(event) => selectSubtitleLanguage(event.target.value)}
              >
                <option value="off">{t("subtitlesOff")}</option>
                {(playbackData.subtitles ?? []).map((track) => (
                  <option key={track.id} value={track.language}>
                    {languageLabel(track.language, track.label)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <span className="hidden sm:inline">{t("progressSaved")}</span>
        </span>
      </div>
    </div>
  );
}
