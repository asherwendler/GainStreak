// Weekly summary numbers for one Monday-to-Sunday week (server only).
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import { weekOf } from "@/lib/streak";
import type { StreakData } from "@/lib/data/streak";

export type WeekSummary = {
  days: string[]; // Mon..Sun
  daysSoFar: number; // days in this week up to today
  completed: number;
  loggedDays: number;
  avgCalories: number | null;
  avgProtein: number | null;
  workouts: number;
  avgRating: number | null;
  weighIns: number;
  weightChange: number | null; // lb, vs the last weigh-in before the week (or the first one in it)
  lastWeight: number | null;
  heaviest: { exercise: string; weight: number; reps: number } | null;
  xp: number;
};

export async function getWeekSummary(anyDay: string, today: string, streak: StreakData): Promise<WeekSummary> {
  const days = weekOf(anyDay);
  const start = days[0];
  const end = days[6];
  const supabase = await createClient();

  const [mealsRes, workoutsRes, weighRes, beforeRes] = await Promise.all([
    supabase.from("meal_logs").select("eaten_on, servings, calories, protein").gte("eaten_on", start).lte("eaten_on", end),
    supabase
      .from("workouts")
      .select("done_on, rating, workout_sets (exercise, reps, weight)")
      .gte("done_on", start)
      .lte("done_on", end),
    supabase.from("weigh_ins").select("weighed_on, weight").gte("weighed_on", start).lte("weighed_on", end).order("weighed_on"),
    supabase.from("weigh_ins").select("weight").lt("weighed_on", start).order("weighed_on", { ascending: false }).limit(1),
  ]);
  for (const r of [mealsRes, workoutsRes, weighRes, beforeRes]) if (r.error) throw new Error(r.error.message);

  // Food: totals per day, then average over the days with food logged.
  const perDay = new Map<string, { cal: number; protein: number }>();
  for (const m of mealsRes.data ?? []) {
    const d = perDay.get(m.eaten_on) ?? { cal: 0, protein: 0 };
    d.cal += Number(m.calories) * Number(m.servings);
    d.protein += Number(m.protein) * Number(m.servings);
    perDay.set(m.eaten_on, d);
  }
  const totals = [...perDay.values()];
  const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

  // Workouts: only ones with at least one set count.
  type SetRow = { exercise: string; reps: number; weight: number };
  const workouts = (workoutsRes.data ?? []).filter((w) => ((w.workout_sets as SetRow[] | null) ?? []).length > 0);
  const ratings = workouts.map((w) => w.rating).filter((r): r is number => typeof r === "number");
  let heaviest: WeekSummary["heaviest"] = null;
  for (const w of workouts) {
    for (const s of (w.workout_sets as SetRow[]) ?? []) {
      const weight = Number(s.weight);
      if (weight > 0 && (!heaviest || weight > heaviest.weight)) {
        heaviest = { exercise: s.exercise, weight, reps: Number(s.reps) };
      }
    }
  }

  // Weight: last weigh-in this week vs the last one before it (or the first one this week).
  const weighs = (weighRes.data ?? []).map((w) => Number(w.weight));
  const before = beforeRes.data?.[0] ? Number(beforeRes.data[0].weight) : null;
  const lastWeight = weighs.length ? weighs[weighs.length - 1] : null;
  const baseline = before ?? (weighs.length > 1 ? weighs[0] : null);
  const weightChange = lastWeight !== null && baseline !== null ? Math.round((lastWeight - baseline) * 10) / 10 : null;

  const completed = days.filter((d) => d <= today && streak.days.get(d)?.complete).length;
  const daysSoFar = days.filter((d) => d <= today).length;

  return {
    days,
    daysSoFar,
    completed,
    loggedDays: perDay.size,
    avgCalories: avg(totals.map((t) => t.cal)),
    avgProtein: avg(totals.map((t) => t.protein)),
    workouts: workouts.length,
    avgRating: avg(ratings),
    weighIns: weighs.length,
    weightChange,
    lastWeight,
    heaviest,
    // Same rules as total XP (see lib/badges.ts), for this week only.
    xp: perDay.size * 10 + workouts.length * 20 + completed * 30 + weighs.length * 5,
  };
}

/** Monday of the week before / after. */
export const prevWeek = (monday: string) => addDays(monday, -7);
export const nextWeek = (monday: string) => addDays(monday, 7);
