-- GainStreak: earned badges (Phase 8a)
-- Paste into Supabase -> SQL Editor -> New query, then click Run.
-- One row per badge the user has earned; "seen" flips to true after the
-- "New badge!" pop-up is dismissed. Badges are never taken away.

create table if not exists public.user_badges (
  user_id   uuid not null default auth.uid() references auth.users (id) on delete cascade,
  badge_id  text not null check (char_length(badge_id) <= 40),
  earned_on date not null,
  seen      boolean not null default false,
  primary key (user_id, badge_id)
);

alter table public.user_badges enable row level security;

drop policy if exists "Own badges" on public.user_badges;
create policy "Own badges" on public.user_badges for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- This project doesn't auto-grant new tables, so allow logged-in users explicitly.
grant select, insert, update on public.user_badges to authenticated;
