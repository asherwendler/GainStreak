-- GainStreak: meal log + saved foods (Phase 3)
-- Paste into Supabase -> SQL Editor -> New query, then click Run.
-- Macros are stored PER SERVING; the app multiplies by servings for totals.

create table if not exists public.meal_logs (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on   date not null,                                   -- the user's local day
  name       text not null check (char_length(name) between 1 and 100),
  servings   numeric(5,2) not null default 1 check (servings > 0 and servings <= 50),
  calories   numeric(7,1) not null check (calories >= 0 and calories <= 10000),
  protein    numeric(6,1) not null check (protein >= 0 and protein <= 1000),
  carbs      numeric(6,1) not null check (carbs >= 0 and carbs <= 1000),
  fat        numeric(6,1) not null check (fat >= 0 and fat <= 1000),
  source     text not null default 'manual' check (source in ('manual', 'saved', 'ai')),
  created_at timestamptz not null default now()
);
create index if not exists meal_logs_user_day on public.meal_logs (user_id, eaten_on);

create table if not exists public.saved_foods (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name       text not null check (char_length(name) between 1 and 100),
  calories   numeric(7,1) not null check (calories >= 0 and calories <= 10000),
  protein    numeric(6,1) not null check (protein >= 0 and protein <= 1000),
  carbs      numeric(6,1) not null check (carbs >= 0 and carbs <= 1000),
  fat        numeric(6,1) not null check (fat >= 0 and fat <= 1000),
  created_at timestamptz not null default now()
);
create unique index if not exists saved_foods_user_name on public.saved_foods (user_id, lower(name));

-- Row-level security: users only touch their own rows.
alter table public.meal_logs enable row level security;
alter table public.saved_foods enable row level security;

drop policy if exists "Own meal logs" on public.meal_logs;
create policy "Own meal logs" on public.meal_logs for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Own saved foods" on public.saved_foods;
create policy "Own saved foods" on public.saved_foods for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- This project doesn't auto-grant new tables, so allow logged-in users explicitly.
grant select, insert, update, delete on public.meal_logs, public.saved_foods to authenticated;
