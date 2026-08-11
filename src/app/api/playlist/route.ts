import { NextRequest, NextResponse } from "next/server";
import type { PlaylistResponse, Song } from "@/lib/types";
import { parseISODuration, splitTitleArtist } from "@/lib/utils";

export const runtime = "nodejs";

const YT_API_BASE = "https://www.googleapis.com/youtube/v3";
const MAX_PAGES = 4; // up to 200 songs, plenty for a single "chowk" playlist

interface Thumbnails {
  maxres?: { url?: string };
  standard?: { url?: string };
  high?: { url?: string };
  medium?: { url?: string };
  default?: { url?: string };
}

interface RawPlaylistItem {
  snippet?: {
    title?: string;
    channelTitle?: string;
    videoOwnerChannelTitle?: string;
    position?: number;
    resourceId?: { videoId?: string };
    thumbnails?: Thumbnails;
  };
  contentDetails?: { videoId?: string };
}

interface RawVideoItem {
  id: string;
  snippet?: { title?: string; channelTitle?: string; thumbnails?: Thumbnails };
  contentDetails?: { duration?: string };
}

function pickThumbnail(thumbs: Thumbnails | undefined): string {
  return (
    thumbs?.maxres?.url ||
    thumbs?.standard?.url ||
    thumbs?.high?.url ||
    thumbs?.medium?.url ||
    thumbs?.default?.url ||
    ""
  );
}

async function fetchPlaylistItems(apiKey: string, playlistId: string): Promise<RawPlaylistItem[]> {
  const items: RawPlaylistItem[] = [];
  let pageToken = "";
  let page = 0;

  do {
    const params = new URLSearchParams({
      part: "snippet,contentDetails",
      maxResults: "50",
      playlistId,
      key: apiKey,
    });
    if (pageToken) params.set("pageToken", pageToken);

    const res = await fetch(`${YT_API_BASE}/playlistItems?${params.toString()}`, {
      next: { revalidate: 1800 },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`YouTube playlistItems ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    items.push(...(data.items ?? []));
    pageToken = data.nextPageToken ?? "";
    page += 1;
  } while (pageToken && page < MAX_PAGES);

  return items;
}

async function fetchDurations(apiKey: string, videoIds: string[]): Promise<Map<string, number>> {
  const durations = new Map<string, number>();
  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    const params = new URLSearchParams({ part: "contentDetails", id: batch.join(","), key: apiKey });
    const res = await fetch(`${YT_API_BASE}/videos?${params.toString()}`, {
      next: { revalidate: 1800 },
    });
    if (!res.ok) continue; // duration is a nice-to-have, don't fail the whole playlist for it
    const data = await res.json();
    for (const item of (data.items ?? []) as RawVideoItem[]) {
      durations.set(item.id, parseISODuration(item.contentDetails?.duration));
    }
  }
  return durations;
}

/** Full metadata (title, channel, thumbnail, duration) for an explicit list
 * of video IDs via the official videos.list endpoint. */
async function fetchVideosById(apiKey: string, videoIds: string[]): Promise<Song[]> {
  const songs: Song[] = [];
  for (let i = 0; i < videoIds.length; i += 50) {
    const batch = videoIds.slice(i, i + 50);
    const params = new URLSearchParams({
      part: "snippet,contentDetails",
      id: batch.join(","),
      key: apiKey,
    });
    const res = await fetch(`${YT_API_BASE}/videos?${params.toString()}`, {
      next: { revalidate: 1800 },
    });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`YouTube videos ${res.status}: ${body.slice(0, 300)}`);
    }
    const data = await res.json();
    for (const item of (data.items ?? []) as RawVideoItem[]) {
      const channelTitle = item.snippet?.channelTitle || "Unknown";
      const { title, artist } = splitTitleArtist(item.snippet?.title || "Untitled", channelTitle);
      songs.push({
        id: item.id,
        videoId: item.id,
        title,
        artist,
        channelTitle,
        thumbnail: pickThumbnail(item.snippet?.thumbnails),
        durationSeconds: parseISODuration(item.contentDetails?.duration),
        position: songs.length,
      });
    }
  }
  return songs;
}

/** Keyless fallback for explicit video IDs using YouTube's public oEmbed
 * endpoint — no API key or quota needed, just real title/author per video.
 * Duration isn't available this way; the live IFrame player fills it in
 * once a track actually loads. */
async function fetchVideosByOEmbed(videoIds: string[]): Promise<Song[]> {
  const results = await Promise.all(
    videoIds.map(async (videoId, index): Promise<Song | null> => {
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(
            `https://www.youtube.com/watch?v=${videoId}`
          )}&format=json`,
          { next: { revalidate: 1800 } }
        );
        if (!res.ok) return null;
        const data = await res.json();
        const channelTitle = data.author_name || "Unknown";
        const { title, artist } = splitTitleArtist(data.title || "Untitled", channelTitle);
        return {
          id: videoId,
          videoId,
          title,
          artist,
          channelTitle,
          thumbnail: data.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          durationSeconds: 0,
          position: index,
        };
      } catch {
        return null;
      }
    })
  );
  return results.filter((s): s is Song => s !== null);
}

function parseVideoIdsParam(raw: string | null): string[] {
  if (!raw) return [];
  return raw
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export async function GET(request: NextRequest) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  const { searchParams } = request.nextUrl;

  const videoIds = [
    ...parseVideoIdsParam(searchParams.get("videoIds")),
    ...parseVideoIdsParam(process.env.YOUTUBE_VIDEO_IDS ?? null),
  ];

  // Explicit video IDs take priority — they need no playlist at all, which
  // matters because YouTube's auto-generated "RD…" radio/mix playlists
  // (the ones a share link's `list=` param often points to) aren't
  // readable through playlistItems.list even with a valid key.
  if (videoIds.length > 0) {
    try {
      const songs = apiKey ? await fetchVideosById(apiKey, videoIds) : await fetchVideosByOEmbed(videoIds);
      const response: PlaylistResponse = { songs, playlistId: null, configured: true };
      return NextResponse.json(response, {
        headers: { "Cache-Control": "s-maxage=1800, stale-while-revalidate=3600" },
      });
    } catch (error) {
      console.error("[/api/playlist] video id lookup failed", error);
      const response: PlaylistResponse = {
        songs: [],
        playlistId: null,
        configured: true,
        error: "Failed to load the configured videos from YouTube.",
      };
      return NextResponse.json(response, { status: 502 });
    }
  }

  const defaultPlaylistId = process.env.YOUTUBE_PLAYLIST_ID;
  const requestedPlaylistId = searchParams.get("playlistId");
  const playlistId = requestedPlaylistId || defaultPlaylistId || null;

  if (!apiKey || !playlistId) {
    const response: PlaylistResponse = {
      songs: [],
      playlistId,
      configured: false,
      error:
        "YouTube playlist not configured. Set YOUTUBE_API_KEY and YOUTUBE_PLAYLIST_ID (or YOUTUBE_VIDEO_IDS).",
    };
    return NextResponse.json(response);
  }

  try {
    const rawItems = await fetchPlaylistItems(apiKey, playlistId);
    const withVideoIds = rawItems.filter(
      (item) => item.snippet?.resourceId?.videoId || item.contentDetails?.videoId
    );
    const playlistVideoIds = withVideoIds.map(
      (item) => (item.snippet?.resourceId?.videoId || item.contentDetails?.videoId) as string
    );
    const durations = await fetchDurations(apiKey, playlistVideoIds);

    const songs: Song[] = withVideoIds.map((item, index) => {
      const videoId = (item.snippet?.resourceId?.videoId || item.contentDetails?.videoId) as string;
      const channelTitle =
        item.snippet?.videoOwnerChannelTitle || item.snippet?.channelTitle || "Unknown";
      const { title, artist } = splitTitleArtist(item.snippet?.title || "Untitled", channelTitle);
      return {
        id: videoId,
        videoId,
        title,
        artist,
        channelTitle,
        thumbnail: pickThumbnail(item.snippet?.thumbnails),
        durationSeconds: durations.get(videoId) ?? 0,
        position: item.snippet?.position ?? index,
      };
    });

    const response: PlaylistResponse = { songs, playlistId, configured: true };
    return NextResponse.json(response, {
      headers: { "Cache-Control": "s-maxage=1800, stale-while-revalidate=3600" },
    });
  } catch (error) {
    console.error("[/api/playlist]", error);
    const response: PlaylistResponse = {
      songs: [],
      playlistId,
      configured: true,
      error: "Failed to load the playlist from YouTube.",
    };
    return NextResponse.json(response, { status: 502 });
  }
}
