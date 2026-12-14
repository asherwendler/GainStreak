import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/data/profile";
import { getMeals, getSavedFoods } from "@/lib/data/meals";
import { addDays, formatDay, getToday, isDateString } from "@/lib/dates";
import { sumMeals } from "@/lib/nutrition";
import { calculateTargets } from "@/lib/targets";
import MacroProgress from "@/components/MacroProgress";
import AddFoodForm from "./AddFoodForm";
import MealRow from "./MealRow";
import { deleteSavedFood, logSavedFood } from "./actions";

export default function LogPage({ searchParams }: PageProps<"/log">) {
  return (
    <main className="page">
      <div className="dashboard">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <LogContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LogContent({ searchParams }: { searchParams: PageProps<"/log">["searchParams"] }) {
  const { user, profile, error } = await getUserAndProfile();
  if (!user) redirect("/login");
  if (error) return <p className="error">{error}</p>;
  if (!profile) redirect("/profile");

  // Which day to show: ?date=YYYY-MM-DD, never in the future.
  const today = await getToday();
  const raw = (await searchParams).date;
  const date = typeof raw === "string" && isDateString(raw) && raw <= today ? raw : today;

  const [meals, saved] = await Promise.all([getMeals(date), getSavedFoods()]);
  const eaten = sumMeals(meals);
  const targets = calculateTargets(profile);
  const dayLabel = formatDay(date, today);

  return (
    <>
      <header className="topbar">
        <Link href="/" className="link">← Dashboard</Link>
        <h1 className="title">Food log</h1>
      </header>

      <nav className="daynav" aria-label="Choose day">
        <Link href={`/log?date=${addDays(date, -1)}`} className="daybtn" aria-label="Previous day">←</Link>
        <strong>{dayLabel}</strong>
        {date < today ? (
          <Link href={`/log?date=${addDays(date, 1)}`} className="daybtn" aria-label="Next day">→</Link>
        ) : (
          <span className="daybtn disabled" aria-hidden>→</span>
        )}
      </nav>

      <MacroProgress eaten={eaten} targets={targets} />

      {saved.length > 0 && (
        <section className="card">
          <h2>Saved foods</h2>
          <p className="muted small">Tap to add one serving.</p>
          <div className="chips">
            {saved.map((f) => (
              <div key={f.id} className="chip">
                <form action={logSavedFood}>
                  <input type="hidden" name="id" value={f.id} />
                  <input type="hidden" name="date" value={date} />
                  <button type="submit" className="chip-add">+ {f.name} <span>{Math.round(f.calories)} cal</span></button>
                </form>
                <form action={deleteSavedFood}>
                  <input type="hidden" name="id" value={f.id} />
                  <button type="submit" className="chip-x" aria-label={`Remove ${f.name} from saved foods`}>×</button>
                </form>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="card">
        <h2>Add food</h2>
        {/* key resets the form when you switch days */}
        <AddFoodForm key={date} date={date} />
      </section>

      <section className="card">
        <h2>Eaten {dayLabel.toLowerCase() === "today" ? "today" : `· ${dayLabel}`}</h2>
        {meals.length === 0 ? (
          <p className="muted">Nothing logged yet.</p>
        ) : (
          <ul className="meals">
            {meals.map((m) => <MealRow key={m.id} meal={m} />)}
          </ul>
        )}
      </section>
    </>
  );
}
