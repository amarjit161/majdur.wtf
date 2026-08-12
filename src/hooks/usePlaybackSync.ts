"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useYouTubePlayer } from "./useYouTubePlayer";
import type { RepeatMode, Song } from "@/lib/types";

function nextIndex(
  current: number,
  length: number,
  shuffle: boolean,
  repeat: RepeatMode
): number | null {
  if (length <= 1) return repeat === "off" ? null : current;
  if (shuffle) {
    let candidate = current;
    while (candidate === current) candidate = Math.floor(Math.random() * length);
    return candidate;
  }
  if (current >= length - 1) return repeat === "all" ? 0 : null;
  return current + 1;
}

function prevIndex(current: number, length: number, shuffle: boolean): number {
  if (length <= 1) return current;
  if (shuffle) {
    let candidate = current;
    while (candidate === current) candidate = Math.floor(Math.random() * length);
    return candidate;
  }
  return current <= 0 ? length - 1 : current - 1;
}

/** Each visitor plays their own local queue — nothing here is shared or
 * synced across devices. (See usePresence for the separate, still-shared
 * "N online" count, which is unrelated to what anyone is playing.) */
export function usePlaybackSync(songs: Song[], containerId: string) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [hasJoined, setHasJoined] = useState(false);

  const songsRef = useRef(songs);
  const indexRef = useRef(currentIndex);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeat);
  const loadedVideoIdRef = useRef<string | null>(null);
  const playerActionsRef = useRef<{ seekTo: (s: number) => void; play: () => void } | null>(null);
  const handleEndedRef = useRef<() => void>(() => {});
  const audioUnlockedRef = useRef(false);

  useEffect(() => {
    songsRef.current = songs;
  }, [songs]);
  useEffect(() => {
    indexRef.current = currentIndex;
  }, [currentIndex]);
  useEffect(() => {
    shuffleRef.current = shuffle;
  }, [shuffle]);
  useEffect(() => {
    repeatRef.current = repeat;
  }, [repeat]);

  const handleEnded = useCallback(() => {
    if (repeatRef.current === "one") {
      playerActionsRef.current?.seekTo(0);
      playerActionsRef.current?.play();
      return;
    }
    const upcoming = nextIndex(
      indexRef.current,
      songsRef.current.length,
      shuffleRef.current,
      repeatRef.current
    );
    if (upcoming === null) return;
    setCurrentIndex(upcoming);
  }, []);

  useEffect(() => {
    handleEndedRef.current = handleEnded;
  }, [handleEnded]);

  const handleOnEnded = useCallback(() => handleEndedRef.current(), []);

  const handleError = useCallback(() => {
    // Ignore the track's own repeat="one" setting here — looping forever on
    // a track that can't play at all would just get stuck, not repeat.
    const upcoming = nextIndex(indexRef.current, songsRef.current.length, shuffleRef.current, "all");
    if (upcoming === null) return;
    loadedVideoIdRef.current = null;
    setCurrentIndex(upcoming);
  }, []);

  const player = useYouTubePlayer({
    containerId,
    onEnded: handleOnEnded,
    onError: handleError,
  });

  useEffect(() => {
    playerActionsRef.current = { seekTo: player.seekTo, play: player.play };
  }, [player.seekTo, player.play]);

  // Load whichever video the current index points to whenever it changes.
  useEffect(() => {
    const song = songs[currentIndex];
    if (!song || !player.isReady) return;
    if (loadedVideoIdRef.current === song.videoId) return;
    loadedVideoIdRef.current = song.videoId;
    player.loadVideo(song.videoId, 0, hasJoined);
  }, [currentIndex, songs, player, hasJoined]);

  const togglePlay = useCallback(() => {
    setHasJoined(true);
    if (player.isPlaying) {
      player.pause();
      return;
    }
    if (!audioUnlockedRef.current) {
      // Mobile Safari/Chrome block a cross-origin YouTube iframe from
      // starting *unmuted* playback, even from a real tap — but they do
      // allow mute -> play -> unmute within that same tap. Do it once per
      // tab; after this, "sticky" gesture activation covers later plays.
      player.mute();
      player.play();
      player.unmute();
      audioUnlockedRef.current = true;
    } else {
      player.play();
    }
  }, [player]);

  const selectIndex = useCallback(
    (index: number) => {
      setHasJoined(true);
      loadedVideoIdRef.current = null;
      setCurrentIndex(index);
    },
    []
  );

  const next = useCallback(() => {
    const upcoming = nextIndex(indexRef.current, songsRef.current.length, shuffleRef.current, "all");
    if (upcoming === null) return;
    selectIndex(upcoming);
  }, [selectIndex]);

  const prev = useCallback(() => {
    selectIndex(prevIndex(indexRef.current, songsRef.current.length, shuffleRef.current));
  }, [selectIndex]);

  const seek = useCallback(
    (seconds: number) => {
      player.seekTo(seconds);
    },
    [player]
  );

  const toggleShuffle = useCallback(() => {
    setShuffle((s) => !s);
  }, []);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => {
      const order: RepeatMode[] = ["off", "all", "one"];
      return order[(order.indexOf(r) + 1) % order.length];
    });
  }, []);

  return {
    currentSong: songs[currentIndex] ?? null,
    currentIndex,
    shuffle,
    repeat,
    hasJoined,
    isReady: player.isReady,
    isPlaying: player.isPlaying,
    isBuffering: player.isBuffering,
    currentTime: player.currentTime,
    duration: player.duration || songs[currentIndex]?.durationSeconds || 0,
    setVolume: player.setVolume,
    actions: { togglePlay, next, prev, selectIndex, seek, toggleShuffle, cycleRepeat },
  };
}
