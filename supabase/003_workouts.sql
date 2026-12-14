-- GainStreak: workout log (Phase 4)
-- Paste into Supabase -> SQL Editor -> New query, then click Run.

-- One workout per user per day (rating + note).
create table if not exists public.workouts (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  done_on    date not null,
  rating     smallint check (rating between 1 and 5),
  note       text check (char_length(note) <= 500),
  created_at timestamptz not null default now(),
  unique (user_id, done_on)
);

-- Each set: exercise name, reps, weight in lb (0 = bodyweight).
create table if not exists public.workout_sets (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  workout_id bigint not null references public.workouts (id) on delete cascade,
  exercise   text not null check (char_length(exercise) between 1 and 60),
  set_number smallint not null check (set_number between 1 and 100),
  reps       smallint not null check (reps between 1 and 200),
  weight     numeric(5,1) not null default 0 check (weight between 0 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists workout_sets_workout on public.workout_sets (workout_id);
create index if not exists workout_sets_user_exercise on public.workout_sets (user_id, lower(exercise));

-- Row-level security: users only touch their own rows.
alter table public.workouts enable row level security;
alter table public.workout_sets enable row level security;

drop policy if exists "Own workouts" on public.workouts;
create policy "Own workouts" on public.workouts for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Sets must belong to the user AND to one of the user's own workouts.
drop policy if exists "Own workout sets" on public.workout_sets;
create policy "Own workout sets" on public.workout_sets for all to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = (select auth.uid()))
  );

-- This project doesn't auto-grant new tables, so allow logged-in users explicitly.
grant select, insert, update, delete on public.workouts, public.workout_sets to authenticated;
