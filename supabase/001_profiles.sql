-- GainStreak: profiles table (Phase 2)
-- Paste this whole file into Supabase -> SQL Editor -> New query, then click Run.

create table if not exists public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  height_in      integer not null check (height_in between 48 and 96),       -- total inches
  age            integer not null check (age between 13 and 100),
  sex            text    not null check (sex in ('male', 'female')),
  start_weight   numeric(5,1) not null check (start_weight between 60 and 600), -- lb, set on first save
  current_weight numeric(5,1) not null check (current_weight between 60 and 600),
  goal_weight    numeric(5,1) not null check (goal_weight between 60 and 600),
  pace           numeric(3,2) not null check (pace in (0.25, 0.5, 0.75, 1)),  -- lb per week
  activity       text    not null check (activity in ('sedentary', 'light', 'moderate', 'very', 'extra')),
  gym_days       smallint[] not null default '{}',                           -- 0 = Sun ... 6 = Sat
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

-- Row-level security: each user can only see and change their own profile.
alter table public.profiles enable row level security;

drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Let logged-in users reach the table at all (the policies above then limit them to their own row).
grant select, insert, update on public.profiles to authenticated;
