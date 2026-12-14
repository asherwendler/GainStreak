-- GainStreak: supplements + weigh-ins (Phase 5)
-- Paste into Supabase -> SQL Editor -> New query, then click Run.

-- The user's supplement list. "Removing" one sets active = false so history stays.
create table if not exists public.supplements (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 60),
  dose       text check (char_length(dose) <= 40),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists supplements_user_active_name
  on public.supplements (user_id, lower(name)) where active;

-- One row per supplement per day it was taken.
create table if not exists public.supplement_logs (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  supplement_id bigint not null references public.supplements (id) on delete cascade,
  taken_on      date not null,
  created_at    timestamptz not null default now(),
  unique (supplement_id, taken_on)
);

-- One weigh-in per user per day (lb).
create table if not exists public.weigh_ins (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  weighed_on date not null,
  weight     numeric(5,1) not null check (weight between 60 and 600),
  created_at timestamptz not null default now(),
  unique (user_id, weighed_on)
);

-- Calorie nudge the user accepted from the "off pace" check.
alter table public.profiles add column if not exists calorie_adjustment smallint not null default 0
  check (calorie_adjustment between -1000 and 1000);
alter table public.profiles add column if not exists adjusted_on date;

-- Row-level security.
alter table public.supplements enable row level security;
alter table public.supplement_logs enable row level security;
alter table public.weigh_ins enable row level security;

drop policy if exists "Own supplements" on public.supplements;
create policy "Own supplements" on public.supplements for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Own supplement logs" on public.supplement_logs;
create policy "Own supplement logs" on public.supplement_logs for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.supplements s where s.id = supplement_id and s.user_id = (select auth.uid()))
  );

drop policy if exists "Own weigh-ins" on public.weigh_ins;
create policy "Own weigh-ins" on public.weigh_ins for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- This project doesn't auto-grant new tables, so allow logged-in users explicitly.
grant select, insert, update, delete on public.supplements, public.supplement_logs, public.weigh_ins to authenticated;
