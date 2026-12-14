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
- [ ] **5. Supplements + weigh-ins** — daily checklist, weight entry, trend chart
- [ ] **6. Streak** — daily check using the rule above, streak counter on dashboard
- [ ] **7. AI meal entry** — plain-language meal → Claude estimates macros → user approves
- [ ] **8. Extras (if time)** — XP + badges, weekly summary, friends leaderboard, polish

## Database tables (planned)
profiles ✓ · meal_logs ✓ · saved_foods ✓ · workouts ✓ · workout_sets ✓ · supplements · supplement_logs · weigh_ins (+ badges, friends later). Every table uses row-level security so users only see their own rows.
