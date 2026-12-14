-- GainStreak: daily target snapshots for the streak (Phase 6)
-- Paste into Supabase -> SQL Editor -> New query, then click Run.
-- Saves each day's targets (and whether it was a gym day) the first time the
-- user uses the app that day, so changing weight or gym days later doesn't
-- re-judge old days.

create table if not exists public.day_targets (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day        date not null,
  calories   integer not null check (calories between 0 and 20000),
  protein    integer not null check (protein between 0 and 2000),
  carbs      integer not null check (carbs between 0 and 2000),
  fat        integer not null check (fat between 0 and 2000),
  gym_day    boolean not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day)
);

alter table public.day_targets enable row level security;

drop policy if exists "Own day targets" on public.day_targets;
create policy "Own day targets" on public.day_targets for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- This project doesn't auto-grant new tables, so allow logged-in users explicitly.
grant select, insert, update, delete on public.day_targets to authenticated;
