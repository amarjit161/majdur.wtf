# MAJDUR.WTF — पुराने गाने, नई महफ़िल

A one-page, illustrated "Labour Chowk" listening room for old Hindi film songs.
Everyone who opens the site lands in the same shared mehfil: one playlist,
synced playback, a live headcount of who else showed up.

- **Playback**: official [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) — no downloading, no scraping, no proxying audio.
- **Playlist metadata**: [YouTube Data API v3](https://developers.google.com/youtube/v3), fetched server-side only.
- **Presence + sync**: [Supabase Realtime](https://supabase.com/docs/guides/realtime) (Presence for online count, Broadcast + a single-row table for shared playback state).
- **Stack**: Next.js (App Router), React, TypeScript, Tailwind CSS v4, Framer Motion.

## How it fits together

```
src/
  app/
    page.tsx              the whole site — one page, client-rendered
    api/playlist/route.ts  server route: calls YouTube Data API, hides the key
  components/
    LabourChowkScene.tsx   full-bleed illustrated background (inline SVG)
    TopBar.tsx              clock · online count · Spotify / YT Music links
    TitleBlock.tsx           LABOUR CHOWK title + CTA
    MusicPlayer.tsx          floating player; the "artwork" slot is the
                             real YouTube iframe, so official branding/
                             attribution is never hidden — custom controls
                             just drive it via the IFrame API
  hooks/
    usePlaylist.ts          fetches /api/playlist
    useYouTubePlayer.ts     thin wrapper around the YT.Player instance
    usePlaybackSync.ts      shared play/pause/seek/next state across tabs
    usePresence.ts           live "N online" via Supabase Presence
    useClock.ts               local time, top-left
supabase/schema.sql         the one table this needs (see below)
```

## 1. YouTube setup

1. In the [Google Cloud Console](https://console.cloud.google.com/apis/library/youtube.googleapis.com), enable **YouTube Data API v3** on a project and create an API key.
2. Make (or pick) a **Public** or **Unlisted** playlist of old Hindi songs and copy its playlist ID (the `list=` value in its URL).
3. Set `YOUTUBE_API_KEY` and `YOUTUBE_PLAYLIST_ID` (see `.env.example`). Both are **server-only** — the browser never sees the key; the client only ever calls our own `/api/playlist`, which is cached for 30 minutes to stay well under quota.

Multiple playlists (60s/70s/Kishore/Rafi/etc.) aren't wired into the UI yet by
design (v1 is one page, one room, one playlist) — but `/api/playlist` already
accepts a `?playlistId=` override, so adding a playlist switcher later doesn't
need any API changes.

## 2. Supabase setup

1. Create a project at [supabase.com](https://supabase.com).
2. Open the SQL editor and run [`supabase/schema.sql`](./supabase/schema.sql). It creates one table, `playback_state`, holding a single row: whatever's currently playing, its position, and shuffle/repeat — so a client that joins late can sync to the room instead of waiting for the next broadcast.
3. Copy the project URL and `anon` public key into `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Never put the `service_role` key in this app — nothing here needs it.
4. Online presence needs no table — it's Supabase Realtime's channel-based Presence feature, entirely in-memory on their end.

If Supabase isn't configured, the site still works: presence falls back to
counting just yourself, and playback sync is disabled — each tab plays
independently instead of erroring out.

## 3. Run it

```bash
npm install
cp .env.example .env.local   # then fill in the four variables above
npm run dev
```

Open http://localhost:3000. Open it in a second tab (or a private window) to
see the online count and shared playback sync in action.

## Notes on how sync works

Any listener can play/pause/skip/seek; that action is broadcast to everyone
else in the room and also persisted to the `playback_state` row so a client
that opens the page later can jump to roughly the right spot instead of
starting cold. Position is reconciled using timestamps (`elapsed = now −
updatedAt`), not a ticking server clock, so there's no backend process to
keep alive.

One real constraint: browsers block autoplay with sound until a user has
interacted with the page. That's why "🎧 आओ, सुनो और जुड़ें" / the play button
exist as an explicit tap — after that, this tab is free to react to
remote play/pause/skip events triggered by other people in the room.

## Compliance notes (YouTube)

- Playback is exclusively through the official IFrame Player API; audio
  never leaves Google's player and is never re-hosted, converted, or proxied.
- The player is never hidden (`display:none` / 0×0) — it's kept as the
  visible "artwork" tile in the player bar, and every track links out to
  `youtube.com` and `music.youtube.com`.
- MAJDUR.WTF doesn't claim ownership of any song; it's a UI in front of a
  YouTube playlist you control.

## Deploying to Vercel

1. Push this repo to GitHub and [import it into Vercel](https://vercel.com/new).
2. Add the four environment variables from `.env.example` in the Vercel project settings (Production **and** Preview).
3. Deploy. No custom build settings needed — it's a standard Next.js App Router app.

## What's intentionally out of scope for v1

- No login/accounts — presence is anonymous (a `crypto.randomUUID()` kept in `localStorage`).
- No multi-playlist switcher, no rooms, no dashboards — one page, one playlist, one shared room.
- No "true host" election for playback control — anyone present can drive it (last write wins). The `playback_state` RLS policy documents this trade-off and how to tighten it later.
