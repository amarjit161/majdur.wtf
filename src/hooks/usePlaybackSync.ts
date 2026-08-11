"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RealtimeChannel } from "@supabase/supabase-js";
import { supabase, ROOM_CHANNEL } from "@/lib/supabase";
import { useYouTubePlayer } from "./useYouTubePlayer";
import type { RepeatMode, Song } from "@/lib/types";

const BROADCAST_EVENT = "playback_sync";
const PERIODIC_SYNC_MS = 5000;
const STALE_POSITION_THRESHOLD_S = 6 * 60 * 60; // ignore ancient "is playing" snapshots

interface SyncPayload {
  videoId: string;
  index: number;
  isPlaying: boolean;
  positionSeconds: number;
  updatedAt: number;
  shuffle: boolean;
  repeat: RepeatMode;
}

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

export function usePlaybackSync(songs: Song[], containerId: string) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>("off");
  const [hasJoined, setHasJoined] = useState(false);

  const songsRef = useRef(songs);
  const indexRef = useRef(currentIndex);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeat);
  const suppressBroadcastRef = useRef(false);
  const channelRef = useRef<RealtimeChannel | null>(null);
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

  const broadcastAndPersist = useCallback((isPlaying: boolean, positionSeconds: number) => {
    if (suppressBroadcastRef.current) return;
    const song = songsRef.current[indexRef.current];
    if (!song) return;

    const payload: SyncPayload = {
      videoId: song.videoId,
      index: indexRef.current,
      isPlaying,
      positionSeconds,
      updatedAt: Date.now(),
      shuffle: shuffleRef.current,
      repeat: repeatRef.current,
    };

    channelRef.current?.send({ type: "broadcast", event: BROADCAST_EVENT, payload });

    if (supabase) {
      supabase
        .from("playback_state")
        .update({
          video_id: payload.videoId,
          playlist_index: payload.index,
          is_playing: payload.isPlaying,
          position_seconds: payload.positionSeconds,
          shuffle: payload.shuffle,
          repeat_mode: payload.repeat,
          updated_at: new Date(payload.updatedAt).toISOString(),
        })
        .eq("id", 1)
        .then(({ error }) => {
          if (error) console.warn("[playback_state] update failed", error.message);
        });
    }
  }, []);

  const handleEnded = useCallback(() => {
    if (repeatRef.current === "one") {
      playerActionsRef.current?.seekTo(0);
      playerActionsRef.current?.play();
      broadcastAndPersist(true, 0);
      return;
    }
    const upcoming = nextIndex(
      indexRef.current,
      songsRef.current.length,
      shuffleRef.current,
      repeatRef.current
    );
    if (upcoming === null) {
      broadcastAndPersist(false, 0);
      return;
    }
    setCurrentIndex(upcoming);
  }, [broadcastAndPersist]);

  useEffect(() => {
    handleEndedRef.current = handleEnded;
  }, [handleEnded]);

  const handleOnEnded = useCallback(() => handleEndedRef.current(), []);
  const handlePlayingChange = useCallback(
    (isPlaying: boolean, currentTime: number) => {
      if (suppressBroadcastRef.current) return;
      broadcastAndPersist(isPlaying, currentTime);
    },
    [broadcastAndPersist]
  );

  const player = useYouTubePlayer({
    containerId,
    onEnded: handleOnEnded,
    onPlayingChange: handlePlayingChange,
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

  // Hydrate from the shared snapshot, then subscribe to live updates.
  useEffect(() => {
    const client = supabase;
    if (!client || songs.length === 0) return;
    let cancelled = false;

    client
      .from("playback_state")
      .select("*")
      .eq("id", 1)
      .single()
      .then(({ data }) => {
        if (cancelled || !data?.video_id) return;
        const idx = songs.findIndex((s) => s.videoId === data.video_id);
        if (idx >= 0) {
          suppressBroadcastRef.current = true;
          setCurrentIndex(idx);
          setShuffle(Boolean(data.shuffle));
          setRepeat((data.repeat_mode as RepeatMode) ?? "off");
          setTimeout(() => {
            suppressBroadcastRef.current = false;
          }, 400);
        }
      });

    const channel = client.channel(ROOM_CHANNEL, {
      config: { broadcast: { self: false } },
    });
    channelRef.current = channel;

    channel
      .on("broadcast", { event: BROADCAST_EVENT }, ({ payload }) => {
        const remote = payload as SyncPayload;
        const idx = songsRef.current.findIndex((s) => s.videoId === remote.videoId);
        if (idx < 0) return;

        suppressBroadcastRef.current = true;
        setShuffle(remote.shuffle);
        setRepeat(remote.repeat);

        const applyToPlayer = () => {
          const elapsed = remote.isPlaying
            ? (Date.now() - remote.updatedAt) / 1000
            : 0;
          const isFresh = elapsed < STALE_POSITION_THRESHOLD_S;
          const targetPosition = isFresh ? remote.positionSeconds + Math.max(elapsed, 0) : remote.positionSeconds;

          if (loadedVideoIdRef.current !== remote.videoId) {
            loadedVideoIdRef.current = remote.videoId;
            player.loadVideo(remote.videoId, Math.max(targetPosition, 0), remote.isPlaying && hasJoined);
          } else {
            player.seekTo(Math.max(targetPosition, 0));
            if (remote.isPlaying && hasJoined) player.play();
            if (!remote.isPlaying) player.pause();
          }
        };

        if (idx !== indexRef.current) setCurrentIndex(idx);
        applyToPlayer();

        setTimeout(() => {
          suppressBroadcastRef.current = false;
        }, 500);
      })
      .subscribe();

    return () => {
      cancelled = true;
      client.removeChannel(channel);
      channelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songs.length > 0, hasJoined]);

  // Periodic drift-correcting broadcast while a track is playing.
  useEffect(() => {
    if (!player.isPlaying) return;
    const interval = setInterval(() => {
      broadcastAndPersist(true, player.currentTime);
    }, PERIODIC_SYNC_MS);
    return () => clearInterval(interval);
  }, [player.isPlaying, player.currentTime, broadcastAndPersist]);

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
      // tab; after this, "sticky" gesture activation covers later plays
      // (including ones triggered remotely by another listener).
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
      broadcastAndPersist(player.isPlaying, seconds);
    },
    [player, broadcastAndPersist]
  );

  const toggleShuffle = useCallback(() => {
    setShuffle((s) => {
      const next = !s;
      shuffleRef.current = next;
      broadcastAndPersist(player.isPlaying, player.currentTime);
      return next;
    });
  }, [broadcastAndPersist, player]);

  const cycleRepeat = useCallback(() => {
    setRepeat((r) => {
      const order: RepeatMode[] = ["off", "all", "one"];
      const next = order[(order.indexOf(r) + 1) % order.length];
      repeatRef.current = next;
      broadcastAndPersist(player.isPlaying, player.currentTime);
      return next;
    });
  }, [broadcastAndPersist, player]);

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
