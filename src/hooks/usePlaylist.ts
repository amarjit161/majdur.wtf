"use client";

import { useEffect, useState } from "react";
import type { Song } from "@/lib/types";

interface PlaylistHookState {
  songs: Song[];
  loading: boolean;
  configured: boolean;
  error: string | null;
}

export function usePlaylist(): PlaylistHookState {
  const [state, setState] = useState<PlaylistHookState>({
    songs: [],
    loading: true,
    configured: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    fetch("/api/playlist")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setState({
          songs: data.songs ?? [],
          loading: false,
          configured: data.configured ?? false,
          error: data.error ?? null,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setState({
          songs: [],
          loading: false,
          configured: false,
          error: "Could not reach the playlist API.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
