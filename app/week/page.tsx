import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/data/profile";
import { getToday, isDateString } from "@/lib/dates";
import { getStreakData } from "@/lib/data/streak";
import { getWeekSummary, nextWeek, prevWeek } from "@/lib/data/week";
import { calculateTargets } from "@/lib/targets";
import { weekOf } from "@/lib/streak";
import { stars } from "@/lib/workouts";

export default function WeekPage({ searchParams }: PageProps<"/week">) {
  return (
    <main className="page">
      <div className="dashboard">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <WeekContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const short = (d: string) =>
  new Date(`${d}T00:00:00Z`).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

async function WeekContent({ searchParams }: { searchParams: PageProps<"/week">["searchParams"] }) {
  const { user, profile, error } = await getUserAndProfile();
  if (!user) redirect("/login");
  if (error) return <p className="error">{error}</p>;
  if (!profile) redirect("/profile");

  const today = await getToday();
  const thisMonday = weekOf(today)[0];
  const raw = (await searchParams).start;
  const requested = typeof raw === "string" && isDateString(raw) ? weekOf(raw)[0] : thisMonday;
  const monday = requested > thisMonday ? thisMonday : requested;

  const streak = await getStreakData(user.id, profile, today);
  const w = await getWeekSummary(monday, today, streak);
  const t = calculateTargets(profile);
  const isThisWeek = monday === thisMonday;
  const pct = (value: number | null, target: number) => (value === null ? null : Math.round((value / target) * 100));

  return (
    <>
      <header className="topbar">
        <Link href="/" className="link">← Dashboard</Link>
        <h1 className="title">Your week</h1>
      </header>

      <nav className="daynav" aria-label="Choose week">
        <Link className="daybtn" href={`/week?start=${prevWeek(monday)}`} aria-label="Previous week">←</Link>
        <strong>{isThisWeek ? "This week" : `${short(w.days[0])} – ${short(w.days[6])}`}</strong>
        {isThisWeek ? (
          <span className="daybtn disabled" aria-hidden>→</span>
        ) : (
          <Link className="daybtn" href={`/week?start=${nextWeek(monday)}`} aria-label="Next week">→</Link>
        )}
      </nav>

      <section className="card streak">
        <h2>Streak days: {w.completed} / {isThisWeek ? `${w.daysSoFar} so far` : 7}</h2>
        <ol className="week" aria-label="Days completed">
          {w.days.map((d, i) => {
            const state = d > today ? "future" : streak.days.get(d)?.complete ? "done" : d === today ? "today" : "missed";
            return (
              <li key={d} className={`week-day ${state}`} title={`${d}: ${state}`}>
                <span className="circle">{state === "done" ? "✓" : ""}</span>
                <span className="small">{DAY_LETTERS[i]}</span>
              </li>
            );
          })}
        </ol>
        <p className="muted small">+{w.xp} XP earned this week</p>
      </section>

      <section className="card">
        <h2>🍽️ Food</h2>
        {w.loggedDays === 0 ? (
          <p className="muted">No food logged this week.</p>
        ) : (
          <ul className="xp-rules">
            <li><span>Days logged</span><strong>{w.loggedDays}</strong></li>
            <li>
              <span>Avg calories / day</span>
              <strong>{Math.round(w.avgCalories!).toLocaleString()} <span className="muted small">({pct(w.avgCalories, t.calories)}% of {t.calories.toLocaleString()})</span></strong>
            </li>
            <li>
              <span>Avg protein / day</span>
              <strong>{Math.round(w.avgProtein!)} g <span className="muted small">({pct(w.avgProtein, t.protein)}% of {t.protein} g)</span></strong>
            </li>
          </ul>
        )}
      </section>

      <section className="card">
        <h2>🏋️ Gym</h2>
        {w.workouts === 0 ? (
          <p className="muted">No workouts logged this week.</p>
        ) : (
          <ul className="xp-rules">
            <li><span>Workouts</span><strong>{w.workouts}</strong></li>
            {w.avgRating !== null && (
              <li><span>Avg rating</span><strong className="stars-text">{stars(Math.round(w.avgRating))} <span className="muted small">({w.avgRating.toFixed(1)})</span></strong></li>
            )}
            {w.heaviest && (
              <li><span>Heaviest set</span><strong>{w.heaviest.exercise}: {w.heaviest.weight} lb × {w.heaviest.reps}</strong></li>
            )}
          </ul>
        )}
      </section>

      <section className="card">
        <h2>⚖️ Weight</h2>
        {w.weighIns === 0 ? (
          <p className="muted">No weigh-ins this week. <Link href="/progress" className="link">Add one →</Link></p>
        ) : (
          <ul className="xp-rules">
            <li><span>Latest</span><strong>{w.lastWeight} lb</strong></li>
            <li>
              <span>Change</span>
              <strong>{w.weightChange === null ? "—" : `${w.weightChange > 0 ? "+" : ""}${w.weightChange} lb`}</strong>
            </li>
            <li><span>Weigh-ins</span><strong>{w.weighIns}</strong></li>
          </ul>
        )}
      </section>
    </>
  );
}
