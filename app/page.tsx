import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUserAndProfile } from "@/lib/data/profile";
import { calculateTargets, DAY_NAMES, formatHeight } from "@/lib/targets";
import { getMeals } from "@/lib/data/meals";
import { getWorkout } from "@/lib/data/workouts";
import { groupByExercise, stars } from "@/lib/workouts";
import { getLocalHour, getToday } from "@/lib/dates";
import { getStreakData } from "@/lib/data/streak";
import StreakCard from "@/components/StreakCard";
import LevelCard from "@/components/LevelCard";
import BadgePopup from "@/components/BadgePopup";
import { getAchievements } from "@/lib/data/achievements";
import { weekOf } from "@/lib/streak";
import { getWeekSummary } from "@/lib/data/week";
import { syncMyStats } from "@/lib/data/friends";
import { sumMeals } from "@/lib/nutrition";
import MacroProgress from "@/components/MacroProgress";
import SupplementChecklist from "@/components/SupplementChecklist";
import WeighInForm from "@/components/WeighInForm";
import { getSupplements, getTakenIds } from "@/lib/data/supplements";
import { getWeighIns } from "@/lib/data/weighins";
import { logOut } from "./login/actions";

export default function Home() {
  if (!isSupabaseConfigured) {
    return (
      <main className="center">
        <div className="card">
          <h1 className="brand">🔥 GainStreak</h1>
          <p>
            Supabase isn&apos;t connected yet. Add <code>NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> to <code>.env.local</code>, then
            restart the dev server.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="page">
      {/* Suspense shows the fallback while the server loads your data. */}
      <Suspense fallback={<p className="muted">Loading…</p>}>
        <Dashboard />
      </Suspense>
    </main>
  );
}

async function Dashboard() {
  const { user, profile, error } = await getUserAndProfile();
  if (!user) redirect("/login");

  if (error) {
    return (
      <div className="card">
        <h1 className="brand">🔥 GainStreak</h1>
        <p className="error">Couldn&apos;t load your profile: {error}</p>
        <p className="muted">
          If this says the table doesn&apos;t exist, run <code>supabase/001_profiles.sql</code> in the
          Supabase SQL Editor.
        </p>
      </div>
    );
  }

  // First visit: send the user to set up their profile.
  if (!profile) redirect("/profile");

  const t = calculateTargets(profile);
  const today = await getToday();
  const [meals, workout, supplements, takenIds, weighIns, streak, hour] = await Promise.all([
    getMeals(today),
    getWorkout(today),
    getSupplements(),
    getTakenIds(today),
    getWeighIns(),
    getStreakData(user.id, profile, today),
    getLocalHour(),
  ]);
  const [achievements, week] = await Promise.all([
    getAchievements(profile, streak, today),
    getWeekSummary(today, today, streak),
  ]);
  // Keep my public scorecard (friends leaderboard) up to date.
  await syncMyStats(user.id, {
    currentStreak: streak.current,
    longestStreak: streak.longest,
    weekXp: week.xp,
    totalXp: achievements.xp,
    level: achievements.level.level,
  });
  const thisWeek = weekOf(today).filter((d) => d <= today);
  const weekDone = week.completed;
  const todaysWeighIn = weighIns.find((w) => w.date === today);
  const eaten = sumMeals(meals);
  const sets = workout?.sets ?? [];
  const exerciseCount = groupByExercise(sets).length;
  const isGymDay = profile.gym_days.includes(new Date(`${today}T00:00:00Z`).getUTCDay());
  const gained = profile.current_weight - profile.start_weight;
  const totalToGain = profile.goal_weight - profile.start_weight;
  const progress = totalToGain > 0 ? Math.min(100, Math.max(0, (gained / totalToGain) * 100)) : 0;

  return (
    <div className="dashboard">
      <header className="topbar">
        <h1 className="brand">🔥 GainStreak</h1>
        <div className="topbar-actions">
          <Link href="/profile" className="link">Edit profile</Link>
          <form action={logOut}>
            <button type="submit" className="small-btn">Log out</button>
          </form>
        </div>
      </header>

      <BadgePopup badges={achievements.newBadges.map(({ id, emoji, name, how }) => ({ id, emoji, name, how }))} />
      <StreakCard streak={streak} today={today} hour={hour} eaten={eaten} targets={streak.todayTargets} />
      <LevelCard a={achievements} />
      <Link href="/week" className="card week-link">
        <span>📅 <strong>Your week</strong> · {weekDone}/{thisWeek.length} streak days so far</span>
        <span className="link small">Summary →</span>
      </Link>

      <MacroProgress eaten={eaten} targets={t} />
      <p className="muted small center-text">
        Target: {t.maintenance.toLocaleString()} to maintain + {t.surplus} surplus to gain {profile.pace} lb/week
        {t.adjustment !== 0 && ` ${t.adjustment > 0 ? "+" : "−"} ${Math.abs(t.adjustment)} pace adjustment`}
      </p>
      <Link href="/log" className="button">+ Log food</Link>

      <section className="card">
        <h2>Today&apos;s workout</h2>
        {sets.length > 0 ? (
          <>
            <p>
              <strong>Done ✓</strong> · {exerciseCount} exercise{exerciseCount === 1 ? "" : "s"} · {sets.length} set
              {sets.length === 1 ? "" : "s"}
              {workout?.rating ? <span className="stars-text"> · {stars(workout.rating)}</span> : null}
            </p>
            {!workout?.rating && <p className="muted small">Don&apos;t forget to rate it.</p>}
            <Link href="/workout" className="link">View workout →</Link>
          </>
        ) : isGymDay ? (
          <>
            <p className="muted">It&apos;s a gym day. Log at least one set to keep your streak.</p>
            <Link href="/workout" className="button secondary-button">🏋️ Log workout</Link>
          </>
        ) : (
          <>
            <p>Rest day 😴 — just hit your macros.</p>
            <Link href="/workout" className="link small">Log a workout anyway →</Link>
          </>
        )}
      </section>

      <section className="card">
        <h2>Supplements</h2>
        <SupplementChecklist supplements={supplements} takenIds={takenIds} date={today} />
      </section>

      <section className="card">
        <h2>Weigh in</h2>
        {todaysWeighIn ? (
          <p className="small">Today: <strong>{todaysWeighIn.weight} lb</strong> ✓ — saving again replaces it.</p>
        ) : (
          <p className="muted small">Weigh yourself in the morning, before eating, for the most consistent numbers.</p>
        )}
        <WeighInForm date={today} current={todaysWeighIn?.weight} />
      </section>

      <section className="card">
        <h2>Weight goal</h2>
        <div className="weights">
          <div><span className="muted small">Start</span><strong>{profile.start_weight} lb</strong></div>
          <div><span className="muted small">Now</span><strong>{profile.current_weight} lb</strong></div>
          <div><span className="muted small">Goal</span><strong>{profile.goal_weight} lb</strong></div>
        </div>
        <div className="bar"><div className="bar-fill" style={{ width: `${progress}%` }} /></div>
        <p className="muted small">
          About {t.weeksToGoal} weeks to go at {profile.pace} lb/week.
        </p>
        <Link href="/progress" className="link">View progress chart →</Link>
      </section>

      <section className="card">
        <h2>Your plan</h2>
        <p className="small">
          {formatHeight(profile.height_in)} · {profile.age} years · Gym days:{" "}
          {profile.gym_days.length ? profile.gym_days.map((d) => DAY_NAMES[d]).join(", ") : "none"}
        </p>
      </section>

      <p className="muted small center-text">Signed in as {user.email}</p>
    </div>
  );
}
