# GainStreak — Plan

A free web app for people trying to **gain** weight: daily macro targets, meal + workout logging, and a Duolingo-style streak.

Stack: Next.js (app) · Supabase (database + login) · GitHub (code) · Vercel (hosting)

## Key rules
- **Units:** lb and ft/in.
- **Targets:** Mifflin-St Jeor maintenance × activity, + surplus (pace × 3500 / 7 kcal/day). Protein 1 g/lb, fat 25% of calories, carbs = the rest. Nudge ±100 kcal if the 2-week weight trend is off pace.
- **Workouts:** each exercise logged as sets × reps × weight; the whole workout gets a 1–5 rating + optional note. Exercise names are remembered for autocomplete and "last time" hints.
- **Streak:** a day counts only if calories, protein, carbs and fat are all within 90–110% of target **and** a workout is logged. On days that aren't one of the user's chosen gym days, macros alone count.

## Phases
- [x] **1. Skeleton + deploy** — Next.js app, Supabase connection, sign up / log in / log out, deployed on Vercel
  - [x] App created, Supabase packages installed
  - [x] Login / sign-up page, protected home page, log out
  - [x] Supabase project created + keys in `.env.local`
  - [x] Pushed to GitHub, imported into Vercel with env vars
- [x] **2. Profile & targets** — onboarding form, calorie/macro targets on dashboard
  - [x] `profiles` table + row-level security (`supabase/001_profiles.sql`, run in Supabase)
  - [x] `/profile` form (first login + Edit profile), target math in `lib/targets.ts`
  - [x] Dashboard: calories, protein/carbs/fat, weight goal progress, gym days
  - [x] Supabase "Confirm email" turned off for easier sign-ups
- [x] **3. Meal log** — add/edit/delete meals, saved foods, today's totals vs targets
  - [x] `meal_logs` + `saved_foods` tables (`supabase/002_meals.sql`, run in Supabase)
  - [x] `/log` page: add food (per-serving macros × servings), edit, delete, day arrows
  - [x] Saved foods: "save as favorite" + one-tap chips
  - [x] Dashboard progress bars (orange under 90%, green 90–110%, red over) + Log food button
  - [x] Time zone cookie so "today" is the user's local day (Vercel runs on UTC)
- [x] **4. Workout log** — exercises + sets, autocomplete, last-time hint, 1–5 rating
  - [x] `workouts` (one per day) + `workout_sets` tables (`supabase/003_workouts.sql`, run in Supabase)
  - [x] `/workout` page: add exercise, + Set (copies last set), edit/delete sets, day arrows
  - [x] Exercise name suggestions; reuses your past spelling ("bench press" → "Bench Press")
  - [x] "Last time" hint from the most recent earlier session
  - [x] Finish workout: 1–5 stars + optional note
  - [x] Dashboard "Today's workout" card (done summary / gym day prompt / rest day)
  - Streak rule: a workout counts once it has at least 1 set (rating optional)
- [x] **5. Supplements + weigh-ins** — daily checklist, weight entry, trend chart
  - [x] `supplements`, `supplement_logs`, `weigh_ins` tables + `profiles.calorie_adjustment` (`supabase/004_supplements_weighins.sql`)
  - [x] Supplement list on Edit profile (quick-add common ones, remove keeps history); tap-to-check on dashboard
  - [x] Dashboard weigh-in (one per day, saving again replaces it); latest weigh-in becomes "Now" weight
  - [x] `/progress`: SVG chart (weigh-ins, 7-day average, on-pace line, goal), weigh-in list, back-fill by date
  - [x] Pace check after 14+ days: < 75% of pace suggests +100 cal, > 125% suggests −100; user taps Apply (max once per 2 weeks), Reset available
- [x] **6. Streak** — daily check using the rule above, streak counter on dashboard
  - [x] `day_targets` table saves each day's targets + gym day, so old days aren't re-judged (`supabase/005_day_targets.sql`)
  - [x] Streak card: flame + count, longest streak, Mon–Sun week circles, today's checklist (4 macros + workout/rest day)
  - [x] Today never breaks the streak while in progress; back-filling a past day can repair it
  - [x] Reminder banner after 6 pm with hours left and what's still needed (in-app only)
- [~] **7. AI meal entry** — plain-language meal → Claude estimates macros → user approves — **built, switched off (no API key)**
  - [x] `lib/ai/estimateMeal.ts`: Claude Opus 5.5 with a fixed JSON reply format; key read on the server only
  - [x] Review list on Food log (edit/remove items, "Add all"); AI items tagged ✨ AI
  - [x] `ai_requests` table caps estimates at 40/day per account (`supabase/006_ai_requests.sql`)
  - [ ] Turn on: add `ANTHROPIC_API_KEY` to `.env.local` and Vercel env vars — the box appears automatically
- [x] **8. Extras** — XP + badges, weekly summary, friends leaderboard, polish
  - [x] **8a. XP, levels, badges + bottom nav** — XP from logged data (food day +10, workout +20, streak day +30, weigh-in +5), level every 500 XP; 13 badges on `/badges`; "New badge!" pop-up once per badge (`user_badges`, `supabase/007_user_badges.sql`); bottom nav bar on every page
  - [x] **8b. Weekly summary** — `/week` page (← → between weeks) with streak days, avg calories/protein vs target, workouts + avg rating, heaviest set, weight change, XP this week; "Your week" card on dashboard
  - [x] "Made for MIS325" footer on every page (Stage 2 requirement)
  - [x] **8c. Friends leaderboard** — `/friends`: pick a username, send/accept/decline/cancel requests, remove friends, leaderboard ranked by current streak then weekly XP (`supabase/008_friends.sql`)
    - Privacy: friends only read a public scorecard (`public_stats`: username, streak, XP, level), never meals/workouts/weight; exact-username lookup only (`find_user_id`). Checked in SQL as a stranger account: 0 rows visible.
    - Scorecard refreshes whenever that user opens the dashboard or Friends page
    - [ ] Still to test with a real second account (send → accept → both see each other)
- [~] **9. Install on phones (PWA)** — **live** (merged 2026-12-14), real-phone test still to do
  - [x] Flame app icon (`design/app-icon.svg`) + manifest so it opens full screen
  - [x] Login rule lets phones read the icon/manifest/offline files while signed out; private pages still go to login
  - [x] "You're offline" page (`public/sw.js` saves only `offline.html`, never personal data)
  - [x] "Add to your phone" steps on Edit profile (hidden once installed)
  - [x] Phone layout: fixed sideways scrolling on Edit profile and Food log, notch/home bar spacing, no zoom when tapping text boxes
  - [x] Merged `pwa` into `main`; live site serves the manifest, icons and offline page
  - [ ] Test on a real iPhone and Android phone
  - [ ] Later: streak reminder notifications, forgot password, delete account

## Database tables (planned)
profiles ✓ · meal_logs ✓ · saved_foods ✓ · workouts ✓ · workout_sets ✓ · supplements ✓ · supplement_logs ✓ · weigh_ins ✓ · day_targets ✓ · ai_requests ✓ · user_badges ✓ · public_stats ✓ · friendships ✓. Every table uses row-level security so users only see their own rows.
