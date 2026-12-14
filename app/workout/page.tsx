import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getUserAndProfile } from "@/lib/data/profile";
import { getExerciseHistory, getWorkout } from "@/lib/data/workouts";
import { formatDay, getToday, isDateString } from "@/lib/dates";
import { formatSets, groupByExercise } from "@/lib/workouts";
import DayNav from "@/components/DayNav";
import AddExerciseForm from "./AddExerciseForm";
import AddSetForm from "./AddSetForm";
import SetRow from "./SetRow";
import RatingForm from "./RatingForm";

export default function WorkoutPage({ searchParams }: PageProps<"/workout">) {
  return (
    <main className="page">
      <div className="dashboard">
        <Suspense fallback={<p className="muted">Loading…</p>}>
          <WorkoutContent searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function WorkoutContent({ searchParams }: { searchParams: PageProps<"/workout">["searchParams"] }) {
  const { user, profile, error } = await getUserAndProfile();
  if (!user) redirect("/login");
  if (error) return <p className="error">{error}</p>;
  if (!profile) redirect("/profile");

  const today = await getToday();
  const raw = (await searchParams).date;
  const date = typeof raw === "string" && isDateString(raw) && raw <= today ? raw : today;

  const [workout, history] = await Promise.all([getWorkout(date), getExerciseHistory(date)]);
  const exercises = groupByExercise(workout?.sets ?? []);
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const isGymDay = profile.gym_days.includes(weekday);

  // Friendly labels for the "Last time" dates.
  const lastLabel: Record<string, string> = {};
  for (const s of Object.values(history.last)) lastLabel[s.date] = formatDay(s.date, today);

  return (
    <>
      <header className="topbar">
        <Link href="/" className="link">← Dashboard</Link>
        <h1 className="title">Workout</h1>
      </header>

      <DayNav basePath="/workout" date={date} today={today} />

      {!isGymDay && exercises.length === 0 && (
        <p className="muted center-text">Rest day 😴 — no workout needed for your streak. You can still log one.</p>
      )}

      {exercises.map((ex) => {
        const lastSet = ex.sets[ex.sets.length - 1];
        const prev = history.last[ex.name.toLowerCase()];
        return (
          <section key={ex.name} className="card">
            <h2>{ex.name}</h2>
            {prev && <p className="hint">Last time ({lastLabel[prev.date]}): {formatSets(prev.sets)}</p>}
            <ul className="sets">
              {ex.sets.map((s, i) => <SetRow key={s.id} set={s} index={i + 1} />)}
            </ul>
            <AddSetForm key={`${ex.name}-${ex.sets.length}`} date={date} exercise={ex.name}
              reps={lastSet.reps} weight={lastSet.weight} />
          </section>
        );
      })}

      <section className="card">
        <h2>{exercises.length ? "Add another exercise" : "Add exercise"}</h2>
        <AddExerciseForm date={date} names={history.names} last={history.last} lastLabel={lastLabel} />
      </section>

      {exercises.length > 0 && (
        <section className="card">
          <h2>Finish workout</h2>
          <RatingForm key={date} date={date}
            rating={workout?.rating ?? null} note={workout?.note ?? null} />
        </section>
      )}
    </>
  );
}
