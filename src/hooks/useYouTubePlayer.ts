"use client";

import { useCallback, useEffect, useRef, useState } from "react";

let apiPromise: Promise<void> | null = null;

/** Loads the official YouTube IFrame Player API script exactly once, even
 * across multiple hook mounts (e.g. React StrictMode's double effect). */
function loadYouTubeApi(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;

  apiPromise = new Promise((resolve) => {
    const previousCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousCallback?.();
      resolve();
    };
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
  });
  return apiPromise;
}

export interface YouTubePlayerApi {
  isReady: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTime: number;
  duration: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seekTo: (seconds: number) => void;
  loadVideo: (videoId: string, startSeconds?: number, autoplay?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unmute: () => void;
}

interface UseYouTubePlayerOptions {
  containerId: string;
  onEnded?: () => void;
  onPlayingChange?: (isPlaying: boolean, currentTime: number) => void;
  onError?: () => void;
}

export function useYouTubePlayer({
  containerId,
  onEnded,
  onPlayingChange,
  onError,
}: UseYouTubePlayerOptions): YouTubePlayerApi {
  const playerRef = useRef<YT.Player | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);

  // Keep the latest callbacks without re-creating the player on every render.
  const onEndedRef = useRef(onEnded);
  const onPlayingChangeRef = useRef(onPlayingChange);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    onEndedRef.current = onEnded;
    onPlayingChangeRef.current = onPlayingChange;
    onErrorRef.current = onError;
  }, [onEnded, onPlayingChange, onError]);

  useEffect(() => {
    let cancelled = false;

    loadYouTubeApi().then(() => {
      if (cancelled) return;
      playerRef.current = new window.YT.Player(containerId, {
        height: "100%",
        width: "100%",
        playerVars: {
          autoplay: 0,
          controls: 0,
          rel: 0,
          playsinline: 1,
          modestbranding: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            setIsReady(true);
            setDuration(playerRef.current?.getDuration() ?? 0);
          },
          onStateChange: (event) => {
            if (cancelled) return;
            const state = event.data;
            const time = playerRef.current?.getCurrentTime() ?? 0;
            setIsBuffering(state === window.YT.PlayerState.BUFFERING);
            if (state === window.YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              onPlayingChangeRef.current?.(true, time);
              setDuration(playerRef.current?.getDuration() ?? 0);
            } else if (state === window.YT.PlayerState.PAUSED) {
              setIsPlaying(false);
              onPlayingChangeRef.current?.(false, time);
            } else if (state === window.YT.PlayerState.ENDED) {
              setIsPlaying(false);
              onPlayingChangeRef.current?.(false, time);
              onEndedRef.current?.();
            }
          },
          // Codes 100/101/150 mean the video is missing or the owner has
          // blocked embedded playback (common for label-owned Bollywood
          // uploads even when the Data API reports embeddable: true) — skip
          // it instead of leaving YouTube's broken-player UI on screen.
          onError: () => {
            if (cancelled) return;
            setIsPlaying(false);
            setIsBuffering(false);
            onErrorRef.current?.();
          },
        },
      });
    });

    const poll = setInterval(() => {
      const player = playerRef.current;
      if (player && typeof player.getCurrentTime === "function") {
        try {
          setCurrentTime(player.getCurrentTime() || 0);
        } catch {
          // player not fully initialised yet
        }
      }
    }, 500);

    return () => {
      cancelled = true;
      clearInterval(poll);
      playerRef.current?.destroy();
      playerRef.current = null;
    };
  }, [containerId]);

  const play = useCallback(() => playerRef.current?.playVideo(), []);
  const pause = useCallback(() => playerRef.current?.pauseVideo(), []);
  const toggle = useCallback(() => {
    if (isPlaying) pause();
    else play();
  }, [isPlaying, play, pause]);

  const seekTo = useCallback((seconds: number) => {
    playerRef.current?.seekTo(seconds, true);
    setCurrentTime(seconds);
  }, []);

  const loadVideo = useCallback((videoId: string, startSeconds = 0, autoplay = true) => {
    const player = playerRef.current;
    if (!player) return;
    if (autoplay) player.loadVideoById({ videoId, startSeconds });
    else player.cueVideoById({ videoId, startSeconds });
    setCurrentTime(startSeconds);
  }, []);

  const setVolume = useCallback((volume: number) => {
    playerRef.current?.setVolume(Math.round(volume * 100));
  }, []);

  const mute = useCallback(() => playerRef.current?.mute(), []);
  const unmute = useCallback(() => playerRef.current?.unMute(), []);

  return {
    isReady,
    isPlaying,
    isBuffering,
    currentTime,
    duration,
    play,
    pause,
    toggle,
    seekTo,
    loadVideo,
    setVolume,
    mute,
    unmute,
  };
}
