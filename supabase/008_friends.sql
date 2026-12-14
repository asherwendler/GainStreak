-- GainStreak: friends + streak leaderboard (Phase 8c)
-- Paste into Supabase -> SQL Editor -> New query, then click Run.
--
-- Privacy: friends never read each other's meals, workouts or weight.
-- Each user keeps one small public "scorecard" row (public_stats) that only
-- they can write and only accepted friends (or someone they sent a request to)
-- can read.

create table if not exists public.public_stats (
  user_id        uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  username       text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  current_streak integer not null default 0,
  longest_streak integer not null default 0,
  week_xp        integer not null default 0,
  total_xp       integer not null default 0,
  level          integer not null default 1,
  updated_at     timestamptz not null default now()
);

create table if not exists public.friendships (
  id         bigint generated always as identity primary key,
  requester  uuid not null default auth.uid() references auth.users (id) on delete cascade,
  addressee  uuid not null references auth.users (id) on delete cascade,
  status     text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  check (requester <> addressee)
);

-- One friendship per pair, whichever way round it was sent.
create unique index if not exists friendships_pair
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

alter table public.public_stats enable row level security;
alter table public.friendships enable row level security;

-- Scorecards: you can read your own, your accepted friends', and those of people
-- who sent YOU a request (so you can see who it is). You can only write your own.
drop policy if exists "Read own or friends stats" on public.public_stats;
create policy "Read own or friends stats" on public.public_stats for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.friendships f
      where (f.status = 'accepted'
             and ((f.requester = (select auth.uid()) and f.addressee = public_stats.user_id)
               or (f.addressee = (select auth.uid()) and f.requester = public_stats.user_id)))
         or (f.status = 'pending' and f.addressee = (select auth.uid()) and f.requester = public_stats.user_id)
    )
  );

drop policy if exists "Write own stats" on public.public_stats;
create policy "Write own stats" on public.public_stats for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Update own stats" on public.public_stats;
create policy "Update own stats" on public.public_stats for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Friend requests: both people can see and delete them; only the requester can
-- send one (always as pending); only the addressee can accept it.
drop policy if exists "See own friendships" on public.friendships;
create policy "See own friendships" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));

drop policy if exists "Send requests" on public.friendships;
create policy "Send requests" on public.friendships for insert to authenticated
  with check (requester = (select auth.uid()) and status = 'pending');

drop policy if exists "Accept requests" on public.friendships;
create policy "Accept requests" on public.friendships for update to authenticated
  using (addressee = (select auth.uid())) with check (addressee = (select auth.uid()) and status = 'accepted');

drop policy if exists "Remove friendships" on public.friendships;
create policy "Remove friendships" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester, addressee));

-- Find someone by their exact username (no browsing or partial matches).
create or replace function public.find_user_id(name text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select user_id from public.public_stats where username = lower(trim(name));
$$;

revoke execute on function public.find_user_id(text) from public, anon;
grant execute on function public.find_user_id(text) to authenticated;

-- This project doesn't auto-grant new tables, so allow logged-in users explicitly.
grant select, insert, update on public.public_stats to authenticated;
grant select, insert, delete on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
