// Loads everything the streak needs and snapshots daily targets (server only).
import { createClient } from "@/lib/supabase/server";
import { addDays, getToday, weekdayOf } from "@/lib/dates";
import { getUserAndProfile } from "@/lib/data/profile";
import { sumMeals, type MealEntry } from "@/lib/nutrition";
import { calculateTargets, type Profile } from "@/lib/targets";
import { evaluateDay, summarizeStreak, type DayResult, type DayTargets } from "@/lib/streak";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Today's targets from the profile, plus whether `date` is a gym day. */
export function targetsFor(profile: Profile, date: string): DayTargets {
  const t = calculateTargets(profile);
  return {
    calories: t.calories,
    protein: t.protein,
    carbs: t.carbs,
    fat: t.fat,
    gymDay: profile.gym_days.includes(weekdayOf(date)),
  };
}

/**
 * Saves the day's targets the first time we see that day, so later profile
 * changes don't re-judge it. Does nothing if the day is already saved.
 */
export async function ensureDayTargets(
  supabase: Supabase, userId: string, profile: Profile, date: string, overwrite = false,
) {
  const t = targetsFor(profile, date);
  await supabase.from("day_targets").upsert(
    {
      user_id: userId,
      day: date,
      calories: Math.round(t.calories),
      protein: Math.round(t.protein),
      carbs: Math.round(t.carbs),
      fat: Math.round(t.fat),
      gym_day: t.gymDay,
    },
    { onConflict: "user_id,day", ignoreDuplicates: !overwrite },
  );
}

/**
 * After the profile changes (weight, pace, gym days, calorie adjustment),
 * update today's saved targets so the streak matches the new targets.
 * Past days keep the targets they had.
 */
export async function refreshTodayTargets() {
  const { user, profile } = await getUserAndProfile();
  if (!user || !profile) return;
  const supabase = await createClient();
  await ensureDayTargets(supabase, user.id, profile, await getToday(), true);
}

/** Saves a day's targets (if not saved yet) before logging food or sets for it. */
export async function snapshotDay(date: string) {
  const { user, profile } = await getUserAndProfile();
  if (!user || !profile) return;
  const supabase = await createClient();
  await ensureDayTargets(supabase, user.id, profile, date);
}

export type StreakData = ReturnType<typeof summarizeStreak> & {
  days: Map<string, DayResult>;
  today: DayResult;
  todayTargets: DayTargets;
};

/** Evaluates the last year of days and summarizes the streak. */
export async function getStreakData(userId: string, profile: Profile, today: string): Promise<StreakData> {
  const supabase = await createClient();
  await ensureDayTargets(supabase, userId, profile, today);

  const since = addDays(today, -365);
  const [mealsRes, workoutsRes, targetsRes] = await Promise.all([
    supabase
      .from("meal_logs")
      .select("eaten_on, servings, calories, protein, carbs, fat")
      .gte("eaten_on", since)
      .limit(20000),
    supabase.from("workouts").select("done_on, workout_sets (count)").gte("done_on", since),
    supabase.from("day_targets").select("day, calories, protein, carbs, fat, gym_day").gte("day", since),
  ]);
  for (const r of [mealsRes, workoutsRes, targetsRes]) if (r.error) throw new Error(r.error.message);

  // Group meals by day.
  const mealsByDay = new Map<string, MealEntry[]>();
  for (const m of mealsRes.data ?? []) {
    const list = mealsByDay.get(m.eaten_on) ?? [];
    list.push({
      id: 0, name: "", source: "manual",
      servings: Number(m.servings), calories: Number(m.calories),
      protein: Number(m.protein), carbs: Number(m.carbs), fat: Number(m.fat),
    });
    mealsByDay.set(m.eaten_on, list);
  }

  const setsByDay = new Map<string, number>();
  for (const w of workoutsRes.data ?? []) {
    const count = (w.workout_sets as { count: number }[] | null)?.[0]?.count ?? 0;
    setsByDay.set(w.done_on, count);
  }

  const savedTargets = new Map<string, DayTargets>();
  for (const t of targetsRes.data ?? []) {
    savedTargets.set(t.day, {
      calories: t.calories, protein: t.protein, carbs: t.carbs, fat: t.fat, gymDay: t.gym_day,
    });
  }

  // Evaluate every day that has any activity, plus today.
  const dates = new Set<string>([...mealsByDay.keys(), ...setsByDay.keys(), today]);
  const days = new Map<string, DayResult>();
  for (const date of dates) {
    if (date > today) continue;
    const targets = savedTargets.get(date) ?? targetsFor(profile, date);
    days.set(date, evaluateDay(date, sumMeals(mealsByDay.get(date) ?? []), setsByDay.get(date) ?? 0, targets));
  }

  const completed = new Set([...days.values()].filter((d) => d.complete).map((d) => d.date));
  const earliest = [...dates].sort()[0] ?? null;

  return {
    ...summarizeStreak(completed, today, earliest),
    days,
    today: days.get(today)!,
    todayTargets: savedTargets.get(today) ?? targetsFor(profile, today),
  };
}
