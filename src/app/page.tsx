"use client";

import Image from "next/image";
import TopBar from "@/components/TopBar";
import TitleBlock from "@/components/TitleBlock";
import MusicPlayer from "@/components/MusicPlayer";
import { usePresence } from "@/hooks/usePresence";
import { usePlaylist } from "@/hooks/usePlaylist";
import { usePlaybackSync } from "@/hooks/usePlaybackSync";

const YT_CONTAINER_ID = "majdur-yt-player";

export default function Home() {
  const onlineCount = usePresence();
  const { songs, loading, configured } = usePlaylist();
  const {
    currentSong,
    isPlaying,
    isBuffering,
    isReady,
    hasJoined,
    currentTime,
    duration,
    shuffle,
    repeat,
    actions,
    setVolume,
  } = usePlaybackSync(songs, YT_CONTAINER_ID);

  return (
    <main className="h-viewport relative w-full overflow-hidden bg-charcoal">
      <div className="absolute inset-0 bg-charcoal">
        <Image
          src="/labour-chowk-bg.png"
          alt="Illustrated Indian labour chowk street scene at dusk, with a red-brick tea stall, a street barber, workers sitting and talking, a bicycle, and banana trees"
          fill
          priority
          quality={85}
          sizes="100vw"
          className="object-contain sm:object-cover"
        />
      </div>
      {/* The artwork has its own title/clock/player painted into it, which
          won't line up pixel-for-pixel with the real, live UI on top at
          every screen size. These scrims dim those baked-in strips so the
          real header pills and player read as the UI, not a duplicate. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-charcoal" />
      <div className="pointer-events-none absolute inset-x-0 top-16 h-24 bg-gradient-to-b from-charcoal to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-40 bg-charcoal" />
      <div className="pointer-events-none absolute inset-x-0 bottom-40 h-64 bg-gradient-to-t from-charcoal to-transparent" />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 60% 46% at 50% 42%, rgba(10,7,5,0.35) 0%, rgba(10,7,5,0.18) 55%, transparent 80%)",
        }}
      />

      <div className="relative z-10 flex h-full flex-col overflow-hidden">
        <TopBar onlineCount={onlineCount} currentSong={currentSong} />
        <TitleBlock onJoin={actions.togglePlay} hasJoined={hasJoined} />
      </div>

      <MusicPlayer
        containerId={YT_CONTAINER_ID}
        song={currentSong}
        isPlaying={isPlaying}
        isBuffering={isBuffering}
        isReady={isReady}
        loading={loading}
        configured={configured}
        hasSongs={songs.length > 0}
        currentTime={currentTime}
        duration={duration}
        shuffle={shuffle}
        repeat={repeat}
        actions={actions}
        setVolume={setVolume}
      />
    </main>
  );
}
