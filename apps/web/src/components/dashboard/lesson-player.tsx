"use client";

import { Toaster, toast } from "@thestariva/ui";
import type { MediaAudioTrack } from "@videojs/react";
import { I18nProvider } from "@videojs/react/i18n";
import { HlsJsVideo } from "@videojs/react/media/hlsjs-video";
import { usePlayer, Video, VideoPlayer, VideoSkin } from "@videojs/react/video";
import { ListVideo, RotateCcw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "~/i18n/navigation";
import type { PlaybackData } from "~/lib/watch.server";
import { saveProgressAction } from "~/lib/watch-actions";
import { LessonNotes } from "./lesson-notes";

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

function storedPlaybackRate(): number | null {
  try {
    const raw = window.localStorage.getItem("preferredPlaybackRate");
    const rate = raw ? Number(raw) : Number.NaN;
    return rate > 0 && rate <= 4 ? rate : null;
  } catch {
    return null;
  }
}

function rememberPlaybackRate(rate: number) {
  try {
    window.localStorage.setItem("preferredPlaybackRate", String(rate));
  } catch {
    // Private browsing may reject localStorage; the rate still applies.
  }
}

function storedVolume(): { volume: number; muted: boolean } | null {
  try {
    const raw = window.localStorage.getItem("preferredVolume");
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { volume?: unknown; muted?: unknown };
    if (typeof parsed.volume !== "number") return null;
    return {
      volume: Math.min(1, Math.max(0, parsed.volume)),
      muted: parsed.muted === true,
    };
  } catch {
    return null;
  }
}

function rememberVolume(volume: number, muted: boolean) {
  try {
    window.localStorage.setItem(
      "preferredVolume",
      JSON.stringify({ volume, muted }),
    );
  } catch {
    // Private browsing may reject localStorage; the volume still applies.
  }
}

/**
 * Restores the preferred playback rate and volume once per source, then
 * saves later user selections — same restore-then-save pattern as
 * TrackPreferences, so the restore never overrides a manual change.
 * Volume writes are rejected by iOS Safari; the store simply clamps them.
 */
function PlaybackPreferences() {
  const store = usePlayer();
  const playbackRate = usePlayer((s) => s.playbackRate);
  const rateAvailability = usePlayer((s) => s.playbackRateAvailability);
  const volume = usePlayer((s) => s.volume);
  const volumeAvailability = usePlayer((s) => s.volumeAvailability);
  const muted = usePlayer((s) => s.muted);
  const mutedAvailability = usePlayer((s) => s.mutedAvailability);
  const restored = useRef(false);
  const lastSaved = useRef<{
    rate: number | null;
    volume: number | null;
    muted: boolean | null;
  }>({ rate: null, volume: null, muted: null });

  useEffect(() => {
    if (playbackRate == null || volume == null || muted == null) return;
    // Rate/volume actions are no-ops until the media attaches, which is
    // signalled by the availability flags leaving their initial state.
    const rateReady = rateAvailability === "available";
    const volumeReady =
      volumeAvailability === "available" || mutedAvailability === "available";
    if (!rateReady && !volumeReady) return;

    if (!restored.current) {
      restored.current = true;
      const savedRate = storedPlaybackRate();
      if (rateReady && savedRate && savedRate !== playbackRate) {
        store.setPlaybackRate(savedRate);
      }
      const savedVolume = storedVolume();
      if (volumeReady && savedVolume) {
        if (savedVolume.volume !== volume) store.setVolume(savedVolume.volume);
        if (savedVolume.muted !== muted) store.setMuted(savedVolume.muted);
      }
      lastSaved.current = {
        rate: savedRate ?? playbackRate,
        volume: savedVolume?.volume ?? volume,
        muted: savedVolume?.muted ?? muted,
      };
      return;
    }

    const last = lastSaved.current;
    if (playbackRate !== last.rate) {
      last.rate = playbackRate;
      rememberPlaybackRate(playbackRate);
    }
    if (volume !== last.volume || muted !== last.muted) {
      last.volume = volume;
      last.muted = muted;
      rememberVolume(volume, muted);
    }
  }, [
    store,
    playbackRate,
    rateAvailability,
    volume,
    volumeAvailability,
    muted,
    mutedAvailability,
  ]);

  return null;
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

const AUTOPLAY_COUNTDOWN_SEC = 8;

export type PlaybackMode = "auto" | "resume" | "replay";

/**
 * End-of-lesson overlay: offers the next lesson with a short countdown and
 * auto-navigates unless the student stays or replays. Rendered above the
 * player, so it must not cover the video before `ended` fires.
 */
function Endscreen({
  nextLesson,
  onReplay,
}: {
  nextLesson: { href: string; title: string } | null;
  onReplay: () => void;
}) {
  const t = useTranslations("Watch");
  const router = useRouter();
  const [cancelled, setCancelled] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(AUTOPLAY_COUNTDOWN_SEC);
  const navigatedRef = useRef(false);
  const headingRef = useRef<HTMLParagraphElement>(null);

  // The overlay appears without any user action, so move focus into it —
  // keyboard and screen-reader users must not be left on a hidden player.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!nextLesson || cancelled || navigatedRef.current) return;
    if (secondsLeft <= 0) {
      navigatedRef.current = true;
      router.push({
        pathname: nextLesson.href,
        query: { autoplay: "1" },
      });
      return;
    }
    const timeout = window.setTimeout(
      () => setSecondsLeft((seconds) => seconds - 1),
      1000,
    );
    return () => window.clearTimeout(timeout);
  }, [nextLesson, cancelled, secondsLeft, router]);

  return (
    <div
      data-interactive="true"
      className="absolute inset-0 z-50 flex overflow-y-auto bg-studio-night/95 p-4 backdrop-blur-sm [--ring:var(--clay)]"
    >
      <div className="m-auto flex max-w-md flex-col items-center gap-3 text-center">
        <p
          ref={headingRef}
          tabIndex={-1}
          className="font-serif text-2xl text-white outline-none sm:text-3xl"
        >
          {t("endTitle")}
        </p>
        {nextLesson ? (
          <>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-clay">
                {t("nextLessonLabel")}
              </p>
              <p className="line-clamp-2 font-medium text-white/90">
                {nextLesson.title}
              </p>
            </div>
            {!cancelled ? (
              <p className="text-sm text-white/85">
                {/* The ticking number must not be in a live region — it would
                    re-announce every second. Screen readers get a static
                    notice instead. */}
                <span aria-hidden="true">
                  {t("upNextIn", { seconds: secondsLeft })}
                </span>
                <span className="sr-only">{t("autoplayNotice")}</span>
              </p>
            ) : null}
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigatedRef.current = true;
                  router.push({
                    pathname: nextLesson.href,
                    query: { autoplay: "1" },
                  });
                }}
                className="studio-button bg-clay text-studio-night hover:bg-clay-hover"
              >
                <ListVideo aria-hidden="true" />
                {t("playNextNow")}
              </button>
              <button
                type="button"
                onClick={onReplay}
                className="studio-button border-white/25 bg-transparent text-white hover:bg-white/10"
              >
                <RotateCcw aria-hidden="true" />
                {t("replay")}
              </button>
            </div>
            {!cancelled ? (
              <button
                type="button"
                onClick={() => setCancelled(true)}
                className="min-h-11 text-sm text-white underline underline-offset-4 hover:text-clay"
              >
                {t("cancelAutoplay")}
              </button>
            ) : null}
          </>
        ) : (
          <button
            type="button"
            onClick={onReplay}
            className="studio-button border-white/25 bg-transparent text-white hover:bg-white/10"
          >
            <RotateCcw aria-hidden="true" />
            {t("replay")}
          </button>
        )}
      </div>
    </div>
  );
}

export function LessonPlayer({
  userId,
  playbackData,
  initialPositionSec,
  playbackMode = "auto",
  autoPlay = false,
  nextLesson = null,
}: {
  userId: string;
  playbackData: PlaybackData;
  initialPositionSec: number;
  playbackMode?: PlaybackMode;
  autoPlay?: boolean;
  nextLesson?: {
    href: string;
    title: string;
  } | null;
}) {
  const t = useTranslations("Watch");
  const locale = useLocale();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [ended, setEnded] = useState(false);
  const lessonId = playbackData.lessonId;

  // Serialize saves through a client-side promise chain: reports fire on
  // pause/ended/interval and must not overtake each other, or an older
  // position could win the race.
  const saveChainRef = useRef<Promise<unknown>>(Promise.resolve());
  const reportFailureRef = useRef(false);
  const saveProgressRef = useRef(
    (input: {
      lessonId: string;
      positionSec: number;
      durationSec?: number;
      completed?: boolean;
    }) => {
      saveChainRef.current = saveChainRef.current.then(async () => {
        let failed = false;
        try {
          const result = await saveProgressAction(input);
          failed = result.status !== "ok";
        } catch {
          failed = true;
        }
        if (failed && !reportFailureRef.current) {
          reportFailureRef.current = true;
          toast.error(t("progressSaveFailed"));
        }
      });
    },
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const onEnded = () => setEnded(true);
    const onPlay = () => setEnded(false);
    video.addEventListener("ended", onEnded);
    video.addEventListener("play", onPlay);
    return () => {
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("play", onPlay);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const report = (completed?: boolean) => {
      const positionSec = Math.floor(video.currentTime);
      if (positionSec <= 0 && !completed) return;
      saveProgressRef.current({
        lessonId,
        positionSec,
        durationSec: Math.floor(video.duration || 0) || undefined,
        completed,
      });
    };
    const restore = () => {
      const shouldRestore =
        initialPositionSec > 5 &&
        Number.isFinite(video.duration) &&
        initialPositionSec < video.duration &&
        (playbackMode === "resume" ||
          (playbackMode === "auto" &&
            initialPositionSec < video.duration - 10));
      if (shouldRestore) video.currentTime = initialPositionSec;
    };
    const ended = () => report(true);
    const paused = () => report();
    // Mobile students often leave by closing the tab or switching apps —
    // neither pause nor the unmount cleanup is guaranteed to run there.
    const hidden = () => {
      if (document.visibilityState === "hidden") report();
    };
    const pagehide = () => report();
    const interval = window.setInterval(() => {
      if (!video.paused) report();
    }, 10_000);

    if (video.readyState >= 1) {
      restore();
    } else {
      video.addEventListener("loadedmetadata", restore, { once: true });
    }
    video.addEventListener("pause", paused);
    video.addEventListener("ended", ended, { once: true });
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", pagehide);
    return () => {
      window.clearInterval(interval);
      video.removeEventListener("loadedmetadata", restore);
      video.removeEventListener("pause", paused);
      video.removeEventListener("ended", ended);
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", pagehide);
      report();
    };
  }, [lessonId, initialPositionSec, playbackMode]);

  useEffect(() => {
    if (!autoPlay) return;
    const video = videoRef.current;
    if (!video) return;

    const requestPlayback = () => {
      void video.play().catch(() => {
        // The paused player remains visible; the student can start it manually.
      });
    };

    if (video.readyState >= 1) {
      requestPlayback();
      return;
    }
    video.addEventListener("loadedmetadata", requestPlayback, { once: true });
    return () => {
      video.removeEventListener("loadedmetadata", requestPlayback);
    };
  }, [autoPlay]);

  const replay = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    void video.play().catch(() => {
      // Autoplay policies can reject play(); the overlay closes on "play"
      // and the student can press the regular play button instead.
    });
    setEnded(false);
  };

  return (
    <div className="relative [--media-accent-color:var(--clay)] [--media-accent-text-color:var(--studio-night)] [--media-font-family:var(--font-geist-sans)] [--media-border-radius:1rem] [--media-focus-ring-color:var(--primary)] sm:[--media-border-radius:1.5rem]">
      <Toaster />
      <I18nProvider locale={locale}>
        <VideoPlayer>
          <VideoSkin
            className={`aspect-video w-full ${ended ? "min-h-96" : ""}`}
          >
            <LessonMedia playbackData={playbackData} videoRef={videoRef} />
            {ended ? (
              <Endscreen
                nextLesson={
                  nextLesson
                    ? { href: nextLesson.href, title: nextLesson.title }
                    : null
                }
                onReplay={replay}
              />
            ) : null}
          </VideoSkin>
          <TrackPreferences
            key={playbackData.url}
            preferredAudioLanguage={playbackData.preferredAudioLanguage}
          />
          <PlaybackPreferences key={`rate-${playbackData.url}`} />
        </VideoPlayer>
      </I18nProvider>
      <LessonNotes
        userId={userId}
        lessonId={lessonId}
        videoRef={videoRef}
        dismissEndscreen={() => setEnded(false)}
      />
    </div>
  );
}
