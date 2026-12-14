-- GainStreak: AI meal estimate usage log (Phase 7)
-- Paste into Supabase -> SQL Editor -> New query, then click Run.
-- One row per "Estimate" tap, so the app can cap estimates per day.

create table if not exists public.ai_requests (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists ai_requests_user_time on public.ai_requests (user_id, created_at);

alter table public.ai_requests enable row level security;

drop policy if exists "Own AI requests" on public.ai_requests;
create policy "Own AI requests" on public.ai_requests for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- This project doesn't auto-grant new tables, so allow logged-in users explicitly.
grant select, insert on public.ai_requests to authenticated;
