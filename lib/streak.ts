// Streak rules (safe to use anywhere).
// A day is complete when calories, protein, carbs and fat are each within
// 90–110% of that day's targets AND, on a gym day, at least one set is logged.
import { addDays } from "@/lib/dates";
import { hitStatus, MACRO_KEYS, type HitStatus, type Macros } from "@/lib/nutrition";

export type DayTargets = Macros & { gymDay: boolean };

export type DayResult = {
  date: string;
  macros: Record<(typeof MACRO_KEYS)[number], HitStatus>;
  macrosHit: boolean;
  gymDay: boolean;
  workoutDone: boolean;
  complete: boolean;
};

export function evaluateDay(date: string, eaten: Macros, sets: number, targets: DayTargets): DayResult {
  const macros = {} as DayResult["macros"];
  for (const k of MACRO_KEYS) macros[k] = hitStatus(eaten[k], targets[k]);
  const macrosHit = MACRO_KEYS.every((k) => macros[k] === "hit");
  const workoutDone = sets > 0;
  return {
    date,
    macros,
    macrosHit,
    gymDay: targets.gymDay,
    workoutDone,
    complete: macrosHit && (!targets.gymDay || workoutDone),
  };
}

export type StreakSummary = {
  current: number; // includes today only once today is complete
  longest: number;
  todayComplete: boolean;
};

/** Counts streaks from a set of completed dates. Today never breaks the streak. */
export function summarizeStreak(completed: Set<string>, today: string, earliest: string | null): StreakSummary {
  const todayComplete = completed.has(today);

  let current = 0;
  let day = todayComplete ? today : addDays(today, -1);
  while (completed.has(day)) {
    current++;
    day = addDays(day, -1);
  }

  let longest = 0;
  let run = 0;
  if (earliest) {
    for (let d = earliest; d <= today; d = addDays(d, 1)) {
      run = completed.has(d) ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
  }
  return { current, longest: Math.max(longest, current), todayComplete };
}

/** Monday-to-Sunday dates of the week containing `date`. */
export function weekOf(date: string) {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay(); // 0 = Sun
  const monday = addDays(date, -((weekday + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}
