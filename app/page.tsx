import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { getUserAndProfile } from "@/lib/data/profile";
import { calculateTargets, DAY_NAMES, formatHeight } from "@/lib/targets";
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

      <section className="card hero">
        <p className="muted">Today&apos;s target</p>
        <p className="big">{t.calories.toLocaleString()} <span>calories</span></p>
        <p className="muted small">
          {t.maintenance.toLocaleString()} to maintain + {t.surplus} surplus to gain {profile.pace} lb/week
        </p>
      </section>

      <section className="macros">
        <Macro label="Protein" grams={t.protein} color="var(--blue)" />
        <Macro label="Carbs" grams={t.carbs} color="var(--orange)" />
        <Macro label="Fat" grams={t.fat} color="var(--purple)" />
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
      </section>

      <section className="card">
        <h2>Your plan</h2>
        <p className="small">
          {formatHeight(profile.height_in)} · {profile.age} years · Gym days:{" "}
          {profile.gym_days.length ? profile.gym_days.map((d) => DAY_NAMES[d]).join(", ") : "none"}
        </p>
        <p className="muted small">Meal logging comes in Phase 3.</p>
      </section>

      <p className="muted small center-text">Signed in as {user.email}</p>
    </div>
  );
}

function Macro({ label, grams, color }: { label: string; grams: number; color: string }) {
  return (
    <div className="card macro" style={{ borderTopColor: color }}>
      <span className="muted small">{label}</span>
      <strong>{grams} g</strong>
    </div>
  );
}
