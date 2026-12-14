import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/data/profile";
import { getWeighIns } from "@/lib/data/weighins";
import { formatDay, getToday } from "@/lib/dates";
import { canAdjust, checkPace } from "@/lib/progress";
import { calculateTargets } from "@/lib/targets";
import WeightChart from "@/components/WeightChart";
import WeighInForm from "@/components/WeighInForm";
import { applyAdjustment, deleteWeighIn, resetAdjustment } from "./actions";

export default function ProgressPage() {
  return (
    <main className="page">
      <div className="dashboard">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <ProgressContent />
        </Suspense>
      </div>
    </main>
  );
}

function signed(n: number, digits = 2) {
  const v = Math.round(n * 10 ** digits) / 10 ** digits;
  return `${v > 0 ? "+" : ""}${v}`;
}

async function ProgressContent() {
  const { user, profile, error } = await getUserAndProfile();
  if (!user) redirect("/login");
  if (error) return <p className="error">{error}</p>;
  if (!profile) redirect("/profile");

  const [today, weighIns] = await Promise.all([getToday(), getWeighIns()]);
  const pace = checkPace(weighIns, profile.pace);
  const targets = calculateTargets(profile);
  const allowed = canAdjust(profile.adjusted_on, today);
  const gained = profile.current_weight - profile.start_weight;

  return (
    <>
      <header className="topbar">
        <Link href="/" className="link">← Dashboard</Link>
        <h1 className="title">Progress</h1>
      </header>

      <section className="card">
        <div className="weights">
          <div><span className="muted small">Start</span><strong>{profile.start_weight} lb</strong></div>
          <div><span className="muted small">Now</span><strong>{profile.current_weight} lb</strong></div>
          <div><span className="muted small">Gained</span><strong>{signed(gained, 1)} lb</strong></div>
        </div>
        <WeightChart weighIns={weighIns} pace={profile.pace} goal={profile.goal_weight} today={today} />
      </section>

      <section className="card">
        <h2>Pace check</h2>
        {pace.status === "not-enough-data" ? (
          <p className="muted">
            Keep weighing in. After about {pace.daysNeeded} more day{pace.daysNeeded === 1 ? "" : "s"} of data,
            we&apos;ll compare your real gain with your {profile.pace} lb/week goal.
          </p>
        ) : (
          <>
            <p>
              You&apos;re gaining <strong>{signed(pace.actualPerWeek)} lb/week</strong> (goal: {profile.pace} lb/week)
              {pace.status === "on-pace" && " — right on pace. 🎯"}
              {pace.status === "slow" && " — slower than planned."}
              {pace.status === "fast" && " — faster than planned (more of it may be fat)."}
            </p>
            {pace.status !== "on-pace" && (allowed ? (
              <form action={applyAdjustment} className="stack">
                <p className="muted small">
                  Suggestion: {pace.suggestion > 0 ? "eat 100 more" : "eat 100 fewer"} calories a day
                  ({targets.calories.toLocaleString()} → {(targets.calories + pace.suggestion).toLocaleString()}).
                </p>
                <button type="submit">Apply {signed(pace.suggestion, 0)} calories</button>
              </form>
            ) : (
              <p className="muted small">
                You changed your calories {profile.adjusted_on === today ? "today" : `on ${formatDay(profile.adjusted_on!, today)}`}.
                Give it 2 weeks before adjusting again.
              </p>
            ))}
          </>
        )}
        {profile.calorie_adjustment !== 0 && (
          <form action={resetAdjustment} className="adjust-row">
            <span className="small">Current adjustment: <strong>{signed(profile.calorie_adjustment, 0)} cal/day</strong></span>
            <button type="submit" className="link">Reset</button>
          </form>
        )}
      </section>

      <section className="card">
        <h2>Add a weigh-in</h2>
        <WeighInForm date={today} pickDate />
      </section>

      <section className="card">
        <h2>Weigh-ins</h2>
        {weighIns.length === 0 ? (
          <p className="muted">No weigh-ins yet.</p>
        ) : (
          <ul className="meals">
            {[...weighIns].reverse().map((w) => (
              <li key={w.id} className="meal">
                <span><strong>{w.weight} lb</strong> <span className="muted small">· {formatDay(w.date, today)}</span></span>
                <form action={deleteWeighIn}>
                  <input type="hidden" name="id" value={w.id} />
                  <button type="submit" className="link danger" aria-label={`Delete weigh-in from ${w.date}`}>Delete</button>
                </form>
              </li>
            ))}
          </ul>
        )}
        <p className="muted small">To fix a weigh-in, save a new weight for the same date — it replaces the old one.</p>
      </section>
    </>
  );
}
