export {};

declare global {
  interface Window {
    YT: typeof YT;
    onYouTubeIframeAPIReady?: () => void;
  }

  namespace YT {
    enum PlayerState {
      UNSTARTED = -1,
      ENDED = 0,
      PLAYING = 1,
      PAUSED = 2,
      BUFFERING = 3,
      CUED = 5,
    }

    interface PlayerEvent {
      target: Player;
      data: number;
    }

    interface PlayerVars {
      autoplay?: 0 | 1;
      controls?: 0 | 1 | 2;
      rel?: 0 | 1;
      playsinline?: 0 | 1;
      modestbranding?: 0 | 1;
      origin?: string;
    }

    interface PlayerOptions {
      height?: string | number;
      width?: string | number;
      videoId?: string;
      playerVars?: PlayerVars;
      events?: {
        onReady?: (event: PlayerEvent) => void;
        onStateChange?: (event: PlayerEvent) => void;
        onError?: (event: PlayerEvent) => void;
      };
    }

    class Player {
      constructor(elementId: string | HTMLElement, options: PlayerOptions);
      playVideo(): void;
      pauseVideo(): void;
      seekTo(seconds: number, allowSeekAhead: boolean): void;
      loadVideoById(options: { videoId: string; startSeconds?: number }): void;
      cueVideoById(options: { videoId: string; startSeconds?: number }): void;
      getCurrentTime(): number;
      getDuration(): number;
      getVolume(): number;
      setVolume(volume: number): void;
      mute(): void;
      unMute(): void;
      destroy(): void;
    }
  }
}
