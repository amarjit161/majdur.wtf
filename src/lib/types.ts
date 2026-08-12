export interface Song {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  thumbnail: string;
  channelTitle: string;
  durationSeconds: number;
  position: number;
  spotifyUrl?: string;
  youtubeMusicUrl?: string;
}

export interface PlaylistResponse {
  songs: Song[];
  playlistId: string | null;
  configured: boolean;
  error?: string;
}

export type RepeatMode = "off" | "all" | "one";

export interface PlaybackState {
  videoId: string;
  index: number;
  isPlaying: boolean;
  positionSeconds: number;
  updatedAt: number;
  shuffle: boolean;
  repeat: RepeatMode;
}
