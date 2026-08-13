"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useYouTubePlayer } from "./useYouTubePlayer";
import type { RepeatMode, Song } from "@/lib/types";

function linearNextIndex(current: number, length: number, repeat: RepeatMode): number | null {
  if (length <= 1) return repeat === "off" ? null : current;
  if (current >= length - 1) return repeat === "all" ? 0 : null;
  return current + 1;
}

function linearPrevIndex(current: number, length: number): number {
  if (length <= 1) return current;
  return current <= 0 ? length - 1 : current - 1;
}

/** Fisher-Yates over the full playlist — a fresh, unseeded order every time
 * it's called, so consecutive shuffle sessions/cycles don't echo each other.
 * `avoid` (the just-finished song) is swapped off position 0 when a new
 * cycle starts back-to-back, so autoplay doesn't feel like it repeated. */
function shuffledOrder(length: number, avoid?: number): number[] {
  const order = Array.from({ length }, (_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (avoid !== undefined && length > 1 && order[0] === avoid) {
    [order[0], order[1]] = [order[1], order[0]];
  }
  return order;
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

  // Shuffle "session" state: a fresh, unseeded permutation of every song is
  // drawn each time shuffle starts, so every index plays exactly once before
  // any repeats. `queue` holds indices not yet played this cycle, `history`
  // holds already-played ones (for prev). Neither survives a shuffle toggle
  // off/on or a brand-new playback session (fresh hook mount).
  const shuffleQueueRef = useRef<number[]>([]);
  const shuffleHistoryRef = useRef<number[]>([]);
  const shuffleReadyRef = useRef(false);
  const startIndexPickedRef = useRef(false);

  useEffect(() => {
    songsRef.current = songs;
    // The playlist loads asynchronously; once it arrives, pick a random
    // starting song instead of leaving currentIndex at its initial 0 —
    // otherwise every fresh page load lands on the same first playlist
    // entry regardless of the shuffle toggle. Runs once per mount/session.
    if (!startIndexPickedRef.current && songs.length > 0) {
      startIndexPickedRef.current = true;
      setCurrentIndex(Math.floor(Math.random() * songs.length));
    }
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

  // Starts a brand-new shuffle cycle over the whole playlist and returns the
  // (randomized) first song to play. Used both when shuffle is switched on
  // and whenever a cycle runs out and needs to reshuffle-and-continue.
  const startShuffleSession = useCallback((): number | null => {
    const length = songsRef.current.length;
    if (length === 0) return null;
    const order = shuffledOrder(length);
    shuffleHistoryRef.current = [];
    shuffleQueueRef.current = order.slice(1);
    shuffleReadyRef.current = true;
    return order[0];
  }, []);

  const advanceShuffle = useCallback((): number => {
    shuffleHistoryRef.current.push(indexRef.current);
    if (shuffleQueueRef.current.length === 0) {
      // Cycle exhausted — every song has played once, reshuffle and keep going.
      shuffleQueueRef.current = shuffledOrder(songsRef.current.length, indexRef.current);
    }
    return shuffleQueueRef.current.shift()!;
  }, []);

  const retreatShuffle = useCallback((): number | null => {
    if (shuffleHistoryRef.current.length === 0) return null;
    shuffleQueueRef.current.unshift(indexRef.current);
    return shuffleHistoryRef.current.pop()!;
  }, []);

  const handleEnded = useCallback(() => {
    if (repeatRef.current === "one") {
      playerActionsRef.current?.seekTo(0);
      playerActionsRef.current?.play();
      return;
    }
    const length = songsRef.current.length;
    if (length === 0) return;
    const upcoming = shuffleRef.current
      ? shuffleReadyRef.current
        ? advanceShuffle()
        : startShuffleSession()
      : linearNextIndex(indexRef.current, length, repeatRef.current);
    if (upcoming === null) return;
    setCurrentIndex(upcoming);
  }, [advanceShuffle, startShuffleSession]);

  useEffect(() => {
    handleEndedRef.current = handleEnded;
  }, [handleEnded]);

  const handleOnEnded = useCallback(() => handleEndedRef.current(), []);

  const handleError = useCallback(() => {
    // Ignore the track's own repeat="one" setting here — looping forever on
    // a track that can't play at all would just get stuck, not repeat.
    const length = songsRef.current.length;
    if (length === 0) return;
    const upcoming = shuffleRef.current
      ? shuffleReadyRef.current
        ? advanceShuffle()
        : startShuffleSession()
      : linearNextIndex(indexRef.current, length, "all");
    if (upcoming === null) return;
    loadedVideoIdRef.current = null;
    setCurrentIndex(upcoming);
  }, [advanceShuffle, startShuffleSession]);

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

  // Manual pick (e.g. from a song list): plays it immediately, and — when
  // shuffle is on — removes it from the current cycle's queue so it won't
  // also come up again via next/autoplay before the cycle reshuffles.
  const selectIndex = useCallback((index: number) => {
    setHasJoined(true);
    loadedVideoIdRef.current = null;
    if (shuffleRef.current) {
      if (shuffleReadyRef.current) {
        shuffleHistoryRef.current.push(indexRef.current);
        const pos = shuffleQueueRef.current.indexOf(index);
        if (pos !== -1) shuffleQueueRef.current.splice(pos, 1);
      } else {
        const order = shuffledOrder(songsRef.current.length).filter((i) => i !== index);
        shuffleHistoryRef.current = [];
        shuffleQueueRef.current = order;
        shuffleReadyRef.current = true;
      }
    }
    setCurrentIndex(index);
  }, []);

  const next = useCallback(() => {
    const length = songsRef.current.length;
    if (length === 0) return;
    const upcoming = shuffleRef.current
      ? shuffleReadyRef.current
        ? advanceShuffle()
        : startShuffleSession()
      : linearNextIndex(indexRef.current, length, "all");
    if (upcoming === null) return;
    setHasJoined(true);
    loadedVideoIdRef.current = null;
    setCurrentIndex(upcoming);
  }, [advanceShuffle, startShuffleSession]);

  const prev = useCallback(() => {
    const length = songsRef.current.length;
    if (length === 0) return;
    const target = shuffleRef.current
      ? shuffleReadyRef.current
        ? retreatShuffle()
        : startShuffleSession()
      : linearPrevIndex(indexRef.current, length);
    if (target === null) return;
    setHasJoined(true);
    loadedVideoIdRef.current = null;
    setCurrentIndex(target);
  }, [retreatShuffle, startShuffleSession]);

  const seek = useCallback(
    (seconds: number) => {
      player.seekTo(seconds);
    },
    [player]
  );

  // Turning shuffle on starts a fresh session: if nothing has played yet
  // this session, shuffle also picks the (randomized) first song instead of
  // always resuming on index 0; if a song is already playing, it keeps
  // playing uninterrupted and only the upcoming queue gets shuffled.
  // Turning shuffle off drops the session so turning it back on reshuffles.
  const toggleShuffle = useCallback(() => {
    const turningOn = !shuffle;
    setShuffle(turningOn);
    if (!turningOn) {
      shuffleReadyRef.current = false;
      shuffleQueueRef.current = [];
      shuffleHistoryRef.current = [];
      return;
    }
    const length = songsRef.current.length;
    if (length === 0) return;
    if (!hasJoined) {
      const first = startShuffleSession();
      if (first !== null) {
        loadedVideoIdRef.current = null;
        setCurrentIndex(first);
      }
    } else {
      shuffleHistoryRef.current = [];
      shuffleQueueRef.current = shuffledOrder(length).filter((i) => i !== indexRef.current);
      shuffleReadyRef.current = true;
    }
  }, [shuffle, hasJoined, startShuffleSession]);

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
