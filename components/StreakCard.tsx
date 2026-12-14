// Streak card: flame + count, this week's circles, today's checklist, reminder.
import Link from "next/link";
import { weekOf, type DayTargets } from "@/lib/streak";
import type { StreakData } from "@/lib/data/streak";
import type { Macros } from "@/lib/nutrition";

const DAY_LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const LABELS = { calories: "Calories", protein: "Protein", carbs: "Carbs", fat: "Fat" } as const;

export default function StreakCard({ streak, today, hour, eaten, targets }: {
  streak: StreakData; today: string; hour: number; eaten: Macros; targets: DayTargets;
}) {
  const t = streak.today;
  const hoursLeft = 24 - hour;
  const showReminder = !streak.todayComplete && hour >= 18;

  const stillNeeded: string[] = [];
  for (const k of Object.keys(LABELS) as (keyof typeof LABELS)[]) {
    const left = Math.round(targets[k] - eaten[k]);
    const unit = k === "calories" ? " cal" : " g";
    if (t.macros[k] === "under") stillNeeded.push(`${left.toLocaleString()}${unit} ${k === "calories" ? "" : k}`.trim());
    if (t.macros[k] === "over") stillNeeded.push(`${k} is over target`);
  }
  if (t.gymDay && !t.workoutDone) stillNeeded.push("a workout");

  return (
    <section className={`card streak ${streak.todayComplete ? "lit" : ""}`}>
      {showReminder && (
        <p className="reminder" role="alert">
          ⚠️ {hoursLeft} hour{hoursLeft === 1 ? "" : "s"} left
          {streak.current > 0 ? ` to save your ${streak.current}-day streak` : " to start a streak today"}.
          {stillNeeded.length > 0 && <> Still needed: {stillNeeded.join(", ")}.</>}
        </p>
      )}

      <div className="streak-head">
        <span className="flame" aria-hidden>🔥</span>
        <div>
          <p className="streak-count">
            {streak.current} <span>day streak</span>
          </p>
          <p className="muted small">
            {streak.todayComplete
              ? `Streak extended! Today is done. 🎉`
              : streak.current > 0
                ? "Complete today to keep it going."
                : "Complete today to start a streak."}
            {streak.longest > 0 && ` · Longest: ${streak.longest}`}
          </p>
        </div>
      </div>

      <ol className="week" aria-label="This week">
        {weekOf(today).map((d, i) => {
          const result = streak.days.get(d);
          const state = d > today ? "future" : result?.complete ? "done" : d === today ? "today" : "missed";
          return (
            <li key={d} className={`week-day ${state}`} title={`${d}: ${state}`}>
              <span className="circle">{state === "done" ? "✓" : ""}</span>
              <span className="small">{DAY_LETTERS[i]}</span>
            </li>
          );
        })}
      </ol>

      <ul className="today-list" aria-label="Today's checklist">
        {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((k) => (
          <li key={k} className={t.macros[k] === "hit" ? "ok" : "todo"}>
            {t.macros[k] === "hit" ? "✓" : "✗"} {LABELS[k]}
          </li>
        ))}
        <li className={!t.gymDay || t.workoutDone ? "ok" : "todo"}>
          {!t.gymDay ? "😴 Rest day" : t.workoutDone ? "✓ Workout" : "✗ Workout"}
        </li>
      </ul>

      {!streak.todayComplete && (
        <p className="muted small">
          Hit all four macros (within 90–110%){t.gymDay ? " and log a workout" : ""} to count today.{" "}
          <Link href="/log" className="link">Log food →</Link>
        </p>
      )}
    </section>
  );
}
