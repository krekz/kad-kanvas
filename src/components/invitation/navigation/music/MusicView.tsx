import { useEffect, useRef } from "react";
import { extractYouTubeId, extractYouTubeStart } from "@/lib/types";
import { useNavbarStyleStore } from "@/stores/navbar-style-store";

const YOUTUBE_ORIGIN = "https://www.youtube.com";
const YOUTUBE_PLAYER_STATES = {
  buffering: 3,
  ended: 0,
  unstarted: -1,
  paused: 2,
  playing: 1,
} as const;

type YouTubePlayerEvent = { data: number };
type YouTubePlayerInstance = { destroy(): void };
type YouTubeIframeApi = {
  Player: new (
    iframe: HTMLIFrameElement,
    options: { events: { onStateChange: (event: YouTubePlayerEvent) => void } },
  ) => YouTubePlayerInstance;
};

declare global {
  interface Window {
    YT?: YouTubeIframeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youTubeApiPromise: Promise<YouTubeIframeApi> | undefined;

function loadYouTubeIframeApi() {
  if (window.YT) return Promise.resolve(window.YT);
  if (youTubeApiPromise) return youTubeApiPromise;
  youTubeApiPromise = new Promise((resolve, reject) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    const restoreReady = () => {
      if (previousReady) window.onYouTubeIframeAPIReady = previousReady;
      else delete window.onYouTubeIframeAPIReady;
    };
    const onReady = () => {
      if (window.onYouTubeIframeAPIReady === onReady) restoreReady();
      previousReady?.();
      if (window.YT) resolve(window.YT);
      else reject(new Error("YouTube player API did not initialize"));
    };
    window.onYouTubeIframeAPIReady = onReady;
    const script = document.createElement("script");
    script.async = true;
    script.src = `${YOUTUBE_ORIGIN}/iframe_api`;
    script.onerror = () => {
      restoreReady();
      youTubeApiPromise = undefined;
      reject(new Error("Unable to load YouTube player API"));
    };
    document.head.append(script);
  });
  return youTubeApiPromise;
}

export function MusicView({
  musicUrl,
  isPublicInvitation = false,
}: {
  musicUrl?: string | null | undefined;
  isPublicInvitation?: boolean | undefined;
}) {
  const { textColor } = useNavbarStyleStore();
  const videoId = extractYouTubeId(musicUrl);
  const start = musicUrl ? extractYouTubeStart(musicUrl) : null;
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const youtubePlayerRef = useRef<YouTubePlayerInstance | null>(null);
  const youtubePlayerStateHandlerRef = useRef<
    (event: YouTubePlayerEvent) => void
  >(() => {});
  const youtubePlayerDestroyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!videoId) return;
    if (youtubePlayerDestroyTimerRef.current !== null) {
      window.clearTimeout(youtubePlayerDestroyTimerRef.current);
      youtubePlayerDestroyTimerRef.current = null;
    }
    let started = false;
    let playerReady = false;
    let startSentBeforeReady = false;
    let fadeInterval: number | null = null;
    let volume = 35;
    let playerState = -1;
    let shouldBePlaying = false;
    let hiddenWhilePlaying = false;
    let resumePending = false;
    let active = true;

    const send = (func: string, args: unknown = "") =>
      iframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ args, event: "command", func }),
        YOUTUBE_ORIGIN,
      );

    const fadeIn = () => {
      if (fadeInterval !== null) window.clearInterval(fadeInterval);
      startSentBeforeReady = !playerReady;
      send("setVolume", [volume]);
      send("playVideo");
      fadeInterval = window.setInterval(() => {
        volume = Math.min(100, volume + 1.3);
        send("setVolume", [Math.round(volume)]);
        if (volume >= 100 && fadeInterval !== null) {
          window.clearInterval(fadeInterval);
          fadeInterval = null;
        }
      }, 100);
    };
    const startPlayback = () => {
      if (started || playerState === YOUTUBE_PLAYER_STATES.ended) return;
      started = true;
      shouldBePlaying = true;
      fadeIn();
    };
    const onPlayerStateChange = ({ data }: YouTubePlayerEvent) => {
      playerState = data;
      if (data === YOUTUBE_PLAYER_STATES.playing) {
        shouldBePlaying = true;
        startSentBeforeReady = false;
        hiddenWhilePlaying = false;
        resumePending = false;
      } else if (
        data === YOUTUBE_PLAYER_STATES.unstarted &&
        hiddenWhilePlaying &&
        document.visibilityState !== "hidden"
      ) {
        resumePending = true;
      } else if (data === YOUTUBE_PLAYER_STATES.buffering) {
        startSentBeforeReady = false;
      } else if (data === YOUTUBE_PLAYER_STATES.paused) {
        if (document.visibilityState === "hidden") {
          if (!hiddenWhilePlaying) shouldBePlaying = false;
        } else if (hiddenWhilePlaying) {
          resumePending = true;
        } else {
          shouldBePlaying = false;
          resumePending = false;
        }
      } else if (data === YOUTUBE_PLAYER_STATES.ended) {
        shouldBePlaying = false;
        hiddenWhilePlaying = false;
        resumePending = false;
      }
    };
    youtubePlayerStateHandlerRef.current = onPlayerStateChange;

    const onMessage = (e: MessageEvent) => {
      if (
        playerReady ||
        e.origin !== YOUTUBE_ORIGIN ||
        e.source !== iframeRef.current?.contentWindow ||
        typeof e.data !== "string"
      )
        return;
      try {
        const message: unknown = JSON.parse(e.data);
        if (
          !message ||
          typeof message !== "object" ||
          !("event" in message) ||
          message.event !== "listening"
        )
          return;
        playerReady = true;
        if (shouldBePlaying && startSentBeforeReady) {
          send("setVolume", [Math.round(volume)]);
          if (
            playerState !== YOUTUBE_PLAYER_STATES.playing &&
            playerState !== YOUTUBE_PLAYER_STATES.buffering
          )
            send("playVideo");
          startSentBeforeReady = false;
        }
      } catch {
        // Player not ready; ready callback retries.
      }
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        hiddenWhilePlaying =
          shouldBePlaying &&
          playerState !== YOUTUBE_PLAYER_STATES.paused &&
          playerState !== YOUTUBE_PLAYER_STATES.ended;
        if (hiddenWhilePlaying) startSentBeforeReady = false;
        return;
      }
      if (
        hiddenWhilePlaying &&
        (playerState === YOUTUBE_PLAYER_STATES.paused ||
          playerState === YOUTUBE_PLAYER_STATES.unstarted)
      )
        resumePending = true;
    };
    const resumePlayback = () => {
      if (
        !resumePending ||
        (playerState !== YOUTUBE_PLAYER_STATES.paused &&
          playerState !== YOUTUBE_PLAYER_STATES.unstarted)
      )
        return;
      resumePending = false;
      hiddenWhilePlaying = false;
      shouldBePlaying = true;
      send("playVideo");
    };
    const onPublicInteraction = () => {
      if (!started) {
        startPlayback();
        return;
      }
      if (
        hiddenWhilePlaying &&
        (playerState === YOUTUBE_PLAYER_STATES.paused ||
          playerState === YOUTUBE_PLAYER_STATES.unstarted)
      )
        resumePending = true;
      resumePlayback();
    };

    if (isPublicInvitation) {
      const attachPlayer = (api: YouTubeIframeApi) => {
        if (!active || !iframeRef.current || youtubePlayerRef.current) return;
        youtubePlayerRef.current = new api.Player(iframeRef.current, {
          events: {
            onStateChange: (event) =>
              youtubePlayerStateHandlerRef.current(event),
          },
        });
      };
      if (window.YT) attachPlayer(window.YT);
      else void loadYouTubeIframeApi().then(attachPlayer, () => {});
    }

    window.addEventListener("message", onMessage);
    if (isPublicInvitation) {
      document.addEventListener("visibilitychange", onVisibilityChange);
      document.addEventListener("pointerdown", onPublicInteraction, true);
      document.addEventListener("click", onPublicInteraction, true);
      document.addEventListener("wheel", onPublicInteraction, {
        passive: true,
      });
      document.addEventListener("keydown", onPublicInteraction, true);
    } else {
      document.addEventListener("scroll", onPublicInteraction, { once: true });
      document.addEventListener("pointerdown", onPublicInteraction, true);
    }

    return () => {
      active = false;
      window.removeEventListener("message", onMessage);
      if (isPublicInvitation) {
        document.removeEventListener("visibilitychange", onVisibilityChange);
        document.removeEventListener("pointerdown", onPublicInteraction, true);
        document.removeEventListener("click", onPublicInteraction, true);
        document.removeEventListener("wheel", onPublicInteraction);
        document.removeEventListener("keydown", onPublicInteraction, true);
        if (youtubePlayerRef.current) {
          youtubePlayerDestroyTimerRef.current = window.setTimeout(() => {
            youtubePlayerRef.current?.destroy();
            youtubePlayerRef.current = null;
            youtubePlayerDestroyTimerRef.current = null;
          }, 0);
        }
      } else {
        document.removeEventListener("scroll", onPublicInteraction);
        document.removeEventListener("pointerdown", onPublicInteraction, true);
      }
      if (fadeInterval !== null) {
        window.clearInterval(fadeInterval);
        fadeInterval = null;
      }
    };
  }, [isPublicInvitation, videoId]);

  if (!videoId) {
    return (
      <p className="text-sm" style={{ color: textColor }}>
        No music set for this card.
      </p>
    );
  }
  return (
    <div className="grid gap-1">
      <div
        className="relative w-full overflow-hidden"
        style={{ paddingBottom: "56.25%" }}
      >
        <iframe
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
          key={videoId}
          ref={iframeRef}
          src={`https://www.youtube.com/embed/${videoId}?enablejsapi=1&rel=0${start ? `&start=${start}` : ""}`}
          title="Background music"
        />
      </div>
    </div>
  );
}
