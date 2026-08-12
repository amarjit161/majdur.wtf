"use client";

import { motion } from "framer-motion";
import { useClock } from "@/hooks/useClock";
import type { Song } from "@/lib/types";

interface TopBarProps {
  onlineCount: number;
  currentSong: Song | null;
}

function spotifyUrlFor(song: Song | null): string {
  if (!song) return "https://open.spotify.com";
  if (song.spotifyUrl) return song.spotifyUrl;
  return `https://open.spotify.com/search/${encodeURIComponent(`${song.title} ${song.artist}`)}`;
}

function youtubeMusicUrlFor(song: Song | null): string {
  if (!song) return "https://music.youtube.com";
  if (song.youtubeMusicUrl) return song.youtubeMusicUrl;
  if (song.videoId) return `https://music.youtube.com/watch?v=${song.videoId}`;
  return `https://music.youtube.com/search?q=${encodeURIComponent(`${song.title} ${song.artist}`)}`;
}

export default function TopBar({ onlineCount, currentSong }: TopBarProps) {
  const time = useClock();

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: "easeOut" }}
      className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-5"
    >
      <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-white/10 bg-charcoal/60 px-3 py-1.5 text-xs font-medium text-cream/90 backdrop-blur-md sm:px-4 sm:py-2 sm:text-sm">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" className="text-mustard">
          <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" />
          <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span suppressHydrationWarning>{time ?? "--:--"}</span>
      </div>

      <div className="pointer-events-auto absolute left-1/2 top-3 -translate-x-1/2 sm:top-5">
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-charcoal/60 px-3 py-1.5 text-xs font-medium text-cream/90 backdrop-blur-md sm:px-4 sm:py-2 sm:text-sm">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-mutedgreen opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-mutedgreen" />
          </span>
          <span>{onlineCount} online</span>
        </div>
      </div>

      <div className="pointer-events-auto flex items-center gap-2">
        <a
          href={spotifyUrlFor(currentSong)}
          target="_blank"
          rel="noopener noreferrer"
          title="Open on Spotify"
          className="flex items-center gap-1.5 rounded-full border border-white/10 bg-charcoal/60 px-2.5 py-1.5 text-xs font-medium text-cream/90 backdrop-blur-md transition hover:bg-charcoal/80 hover:border-mutedgreen/60 sm:px-4 sm:py-2 sm:text-sm"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="#1DB954" aria-hidden="true">
            <circle cx="12" cy="12" r="12" fill="#1DB954" />
            <path
              d="M6.5 9.8c3.2-.9 7-.7 9.9 1 .3.2.4.6.2.9-.2.3-.6.4-.9.2-2.6-1.5-6-1.7-8.8-.9-.4.1-.7-.1-.8-.4-.1-.4.1-.7.4-.8Zm-.2 2.9c2.7-.8 6-.6 8.5.8.3.2.4.6.2.9-.2.3-.6.4-.9.2-2.2-1.3-5.2-1.5-7.5-.8-.3.1-.6-.1-.7-.4-.1-.3.1-.6.4-.7Zm7.9 3.5c-2-1.2-4.5-1.4-6.7-.8-.3.1-.5-.1-.6-.3-.1-.3.1-.5.3-.6 2.4-.7 5.2-.5 7.4.9.2.1.3.4.1.6-.1.2-.4.3-.5.2Z"
              fill="white"
            />
          </svg>
          <span className="hidden sm:inline">Spotify</span>
        </a>
        <a
          href={youtubeMusicUrlFor(currentSong)}
          target="_blank"
          rel="noopener noreferrer"
          title="Open on YouTube Music"
          className="flex items-center gap-1.5 rounded-full border border-white/10 bg-charcoal/60 px-2.5 py-1.5 text-xs font-medium text-cream/90 backdrop-blur-md transition hover:bg-charcoal/80 hover:border-brick/60 sm:px-4 sm:py-2 sm:text-sm"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="12" fill="#FF0000" />
            <path d="M9.5 8v8l7-4-7-4Z" fill="white" />
          </svg>
          <span className="hidden sm:inline">YT Music</span>
        </a>
        <a
          href="https://www.amarjit.co.in/"
          target="_blank"
          rel="noopener noreferrer"
          title="Amarjit's portfolio"
          className="flex items-center gap-1.5 rounded-full border border-white/10 bg-charcoal/60 px-3 py-1.5 text-xs font-medium text-cream/90 backdrop-blur-md transition hover:bg-charcoal/80 hover:border-mustard/60 sm:px-4 sm:py-2 sm:text-sm"
        >
          <span className="hidden sm:inline">Amarjit</span>
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 5h5v5M19 5l-8 8M9 5H6a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3" />
          </svg>
        </a>
      </div>
    </motion.header>
  );
}
