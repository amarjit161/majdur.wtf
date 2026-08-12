"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import Equalizer from "./Equalizer";
import {
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  RepeatIcon,
  ShuffleIcon,
  VolumeIcon,
  YouTubeIcon,
} from "./icons";
import { cn, formatTime } from "@/lib/utils";
import type { RepeatMode, Song } from "@/lib/types";

interface MusicPlayerProps {
  containerId: string;
  song: Song | null;
  isPlaying: boolean;
  isBuffering: boolean;
  isReady: boolean;
  loading: boolean;
  configured: boolean;
  hasSongs: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  actions: {
    togglePlay: () => void;
    next: () => void;
    prev: () => void;
    seek: (seconds: number) => void;
    toggleShuffle: () => void;
    cycleRepeat: () => void;
  };
  setVolume: (v: number) => void;
}

/** Purely informational "audio source" attribution — not a link, not a
 * button, just a subtle icon (+ optional label) so the player reads as a
 * premium music player with YouTube as its source, not a YouTube embed. */
function YouTubeSourceBadge({ className, showLabel }: { className?: string; showLabel?: boolean }) {
  return (
    <span className={cn("flex items-center gap-1.5 text-cream/40", className)} title="Source: YouTube">
      <YouTubeIcon className="h-4 w-4" />
      {showLabel && <span className="text-xs">YouTube</span>}
    </span>
  );
}

function ProgressBar({
  currentTime,
  duration,
  onSeek,
  compact,
}: {
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  compact?: boolean;
}) {
  const [dragValue, setDragValue] = useState<number | null>(null);
  const display = dragValue ?? currentTime;
  const max = Math.max(duration, 1);
  const pct = Math.min(100, (display / max) * 100);

  const commit = () => {
    if (dragValue !== null) {
      onSeek(dragValue);
      setDragValue(null);
    }
  };

  return (
    <div className={cn("group relative flex w-full items-center", compact ? "h-3" : "h-4")}>
      <div
        className={cn(
          "pointer-events-none absolute inset-x-0 rounded-full bg-white/15",
          compact ? "h-[3px]" : "h-1"
        )}
      >
        <div
          className="h-full rounded-full bg-mustard transition-[width] duration-150"
          style={{ width: `${pct}%` }}
        />
      </div>
      <input
        type="range"
        min={0}
        max={max}
        step={0.5}
        value={display}
        onChange={(e) => setDragValue(Number(e.target.value))}
        onMouseUp={commit}
        onTouchEnd={commit}
        onKeyUp={commit}
        aria-label="Seek"
        className="absolute inset-x-0 h-full w-full cursor-pointer opacity-0"
      />
    </div>
  );
}

export default function MusicPlayer({
  containerId,
  song,
  isPlaying,
  isBuffering,
  isReady,
  loading,
  configured,
  hasSongs,
  currentTime,
  duration,
  shuffle,
  repeat,
  actions,
  setVolume,
}: MusicPlayerProps) {
  const [volume, setLocalVolume] = useState(0.8);

  const onVolumeChange = (v: number) => {
    setLocalVolume(v);
    setVolume(v);
  };

  const showEmptyState = !loading && (!configured || !hasSongs);
  const displayDuration = duration || song?.durationSeconds || 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 60 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.3, ease: "easeOut" }}
      className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-0 pb-0 sm:px-4 sm:pb-6"
    >
      <div className="w-full max-w-3xl rounded-t-2xl border-t border-white/10 bg-charcoal/85 shadow-2xl shadow-black/60 backdrop-blur-xl ring-1 ring-black/20 sm:rounded-[26px] sm:border">
        {showEmptyState ? (
          <div className="hindi-text flex flex-col items-center gap-1 px-6 py-5 text-center text-sm text-cream/70">
            <p>प्लेलिस्ट अभी सेट नहीं हुई है।</p>
            <p className="text-xs text-cream/50">
              Set YOUTUBE_API_KEY &amp; YOUTUBE_PLAYLIST_ID to load songs.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2 px-3 py-3 sm:px-5 sm:py-4">
            <div className="flex items-center gap-3 sm:gap-4">
              {/* Artwork slot — the live official YouTube player stays
                  mounted and rendered (not display:none) underneath so
                  YouTube attribution/policy requirements stay intact (the
                  "Watch on YouTube" badge below is the visible attribution
                  link); the real album art spins on top as the CD face. */}
              <div className="relative h-12 w-12 shrink-0 sm:h-16 sm:w-16">
                <div className="absolute inset-0 overflow-hidden rounded-full">
                  <div id={containerId} className="h-full w-full" />
                </div>

                <div
                  className={cn(
                    "cd-disc absolute inset-0 rounded-full bg-black shadow-lg shadow-black/50 ring-1 ring-white/10",
                    isPlaying && "is-spinning"
                  )}
                  aria-hidden="true"
                >
                  <div className="absolute inset-[8%] overflow-hidden rounded-full bg-charcoal">
                    {song?.thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={song.thumbnail}
                        alt=""
                        draggable={false}
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                    <div className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-br from-white/25 via-transparent to-transparent" />
                  </div>
                  <div className="pointer-events-none absolute left-1/2 top-1/2 h-[24%] w-[24%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-charcoal ring-1 ring-black/70">
                    <div className="absolute inset-[22%] rounded-full bg-white/15" />
                  </div>
                </div>

                {(!isReady || isBuffering) && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40">
                    <span className="h-4 w-4 animate-spin rounded-full border-2 border-mustard border-t-transparent" />
                  </div>
                )}
                {song && (
                  <a
                    href={`https://www.youtube.com/watch?v=${song.videoId}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Watch on YouTube"
                    className="absolute -bottom-0.5 -right-0.5 rounded-full ring-2 ring-charcoal"
                  >
                    <YouTubeIcon className="h-4 w-4 sm:h-5 sm:w-5" />
                  </a>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-cream sm:text-base" title={song?.title}>
                  {song?.title ?? "Loading…"}
                </p>
                <p className="truncate text-xs text-cream/60 sm:text-sm" title={song?.artist}>
                  {song?.artist ?? ""}
                </p>
                <p className="mt-0.5 hidden text-[11px] tabular-nums text-cream/40 sm:block">
                  {formatTime(currentTime)} / {formatTime(displayDuration)}
                </p>
              </div>

              {/* Desktop controls */}
              <div className="hidden items-center gap-1 sm:flex">
                <button
                  onClick={actions.toggleShuffle}
                  title="Shuffle"
                  className={cn(
                    "rounded-full p-2 transition hover:bg-white/10",
                    shuffle ? "text-mustard" : "text-cream/60"
                  )}
                >
                  <ShuffleIcon className="h-4 w-4" />
                </button>
                <button
                  onClick={actions.prev}
                  title="Previous"
                  className="rounded-full p-2 text-cream/80 transition hover:bg-white/10 hover:text-cream"
                >
                  <PrevIcon className="h-5 w-5" />
                </button>
                <motion.button
                  whileHover={{ scale: 1.06 }}
                  whileTap={{ scale: 0.94 }}
                  onClick={actions.togglePlay}
                  title={isPlaying ? "Pause" : "Play"}
                  className="mx-1 flex h-11 w-11 items-center justify-center rounded-full bg-brick text-cream shadow-lg shadow-brick/30 transition hover:bg-burnt"
                >
                  {isPlaying ? (
                    <PauseIcon className="h-5 w-5" />
                  ) : (
                    <PlayIcon className="ml-0.5 h-5 w-5" />
                  )}
                </motion.button>
                <button
                  onClick={actions.next}
                  title="Next"
                  className="rounded-full p-2 text-cream/80 transition hover:bg-white/10 hover:text-cream"
                >
                  <NextIcon className="h-5 w-5" />
                </button>
                <button
                  onClick={actions.cycleRepeat}
                  title={`Repeat: ${repeat}`}
                  className={cn(
                    "rounded-full p-2 transition hover:bg-white/10",
                    repeat !== "off" ? "text-mustard" : "text-cream/60"
                  )}
                >
                  <RepeatIcon className="h-4 w-4" mode={repeat} />
                </button>
              </div>

              {/* Mobile play/pause only */}
              <div className="flex items-center gap-1 sm:hidden">
                <button
                  onClick={actions.prev}
                  className="rounded-full p-1.5 text-cream/80"
                  title="Previous"
                >
                  <PrevIcon className="h-5 w-5" />
                </button>
                <motion.button
                  whileTap={{ scale: 0.92 }}
                  onClick={actions.togglePlay}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-brick text-cream"
                  title={isPlaying ? "Pause" : "Play"}
                >
                  {isPlaying ? (
                    <PauseIcon className="h-4 w-4" />
                  ) : (
                    <PlayIcon className="ml-0.5 h-4 w-4" />
                  )}
                </motion.button>
                <button onClick={actions.next} className="rounded-full p-1.5 text-cream/80" title="Next">
                  <NextIcon className="h-5 w-5" />
                </button>
                {song && <YouTubeSourceBadge className="ml-1" />}
              </div>

              <div className="hidden items-center gap-3 border-l border-white/10 pl-3 sm:flex">
                <Equalizer active={isPlaying} className="h-5" />
                <div className="flex items-center gap-1.5 text-cream/70">
                  <VolumeIcon className="h-4 w-4" level={volume} />
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={volume}
                    onChange={(e) => onVolumeChange(Number(e.target.value))}
                    className="h-1 w-16 accent-mustard"
                    aria-label="Volume"
                  />
                </div>
                {song && <YouTubeSourceBadge className="ml-1" showLabel />}
              </div>
            </div>

            <ProgressBar currentTime={currentTime} duration={displayDuration} onSeek={actions.seek} compact />
            <div className="flex justify-between text-[10px] tabular-nums text-cream/40 sm:hidden">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(displayDuration)}</span>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
