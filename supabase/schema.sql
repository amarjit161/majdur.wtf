-- MAJDUR.WTF — Supabase schema
-- Run this in the Supabase SQL editor (or via `supabase db push`).
--
-- Online presence uses Supabase Realtime Presence, which is channel-based
-- and ephemeral — it needs no table. This schema only stores the single
-- shared "what's currently playing" snapshot so a client that joins late
-- (or reloads) can sync to the room instead of waiting for the next
-- broadcast event.

create table if not exists public.playback_state (
  id smallint primary key default 1,
  video_id text,
  playlist_index integer not null default 0,
  is_playing boolean not null default false,
  position_seconds numeric not null default 0,
  shuffle boolean not null default false,
  repeat_mode text not null default 'off',
  updated_at timestamptz not null default now(),
  constraint playback_state_single_row check (id = 1),
  constraint playback_state_repeat_mode check (repeat_mode in ('off', 'all', 'one'))
);

insert into public.playback_state (id)
values (1)
on conflict (id) do nothing;

alter table public.playback_state enable row level security;

-- MVP is fully anonymous (no auth) and the room is a single shared
-- "listen together" state with nothing sensitive in it, so read/write is
-- open to the anon key. Tighten this (e.g. move writes behind an Edge
-- Function with a real host election) before treating any client as
-- trusted for anything beyond "which song is playing".
create policy "playback_state readable by anyone"
  on public.playback_state for select
  to anon, authenticated
  using (true);

create policy "playback_state writable by anyone"
  on public.playback_state for update
  to anon, authenticated
  using (true)
  with check (true);
