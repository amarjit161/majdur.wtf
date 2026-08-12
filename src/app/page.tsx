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
      {/* Clean artwork only — no baked-in title or player, so no scrims
          are needed to hide anything. Full-viewport cover on every
          breakpoint, one continuous image, no gap. The title/kicker/button
          below and the fixed player are independent of this background —
          none of their positions are derived from it. */}
      <div className="absolute inset-0 bg-charcoal">
        <Image
          src="/labour-chowk-clean.png"
          alt="Illustrated Indian labour chowk street scene: a red-brick tea stall with a samosa/chai counter, a street barber, workers sitting and talking, a bicycle, banana trees, and rooftops under a blue sky"
          fill
          priority
          quality={85}
          sizes="100vw"
          className="object-cover"
        />
      </div>
      {/* Only for player legibility against whatever's behind it — not
          hiding anything baked-in. */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-charcoal/80 to-transparent" />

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
