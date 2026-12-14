// Loads workouts for the signed-in user (server only).
import { createClient } from "@/lib/supabase/server";
import type { LastSession, Workout } from "@/lib/workouts";

type Row = Record<string, unknown>;

/** The workout logged on a date (or null), with its sets in order. */
export async function getWorkout(date: string): Promise<Workout | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workouts")
    .select("id, rating, note, workout_sets (id, exercise, set_number, reps, weight, created_at)")
    .eq("done_on", date)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return null;

  const sets = ((data.workout_sets ?? []) as Row[])
    .sort((a, b) => Number(a.id) - Number(b.id))
    .map((s) => ({
      id: Number(s.id),
      exercise: String(s.exercise),
      setNumber: Number(s.set_number),
      reps: Number(s.reps),
      weight: Number(s.weight),
    }));

  return {
    id: Number(data.id),
    rating: data.rating === null ? null : Number(data.rating),
    note: (data.note as string | null) ?? null,
    sets,
  };
}

/**
 * For every exercise the user has done before `date`: their most recent session.
 * Also gives the list of known exercise names for suggestions.
 */
export async function getExerciseHistory(date: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workout_sets")
    .select("id, exercise, reps, weight, workouts!inner (done_on)")
    .lt("workouts.done_on", date)
    .order("id", { ascending: false })
    .limit(2000);
  if (error) throw new Error(error.message);

  const last: Record<string, LastSession> = {};
  for (const row of (data ?? []) as Row[]) {
    const key = String(row.exercise).toLowerCase();
    const w = row.workouts as { done_on: string } | { done_on: string }[];
    const doneOn = Array.isArray(w) ? w[0]?.done_on : w?.done_on;
    if (!last[key]) last[key] = { date: doneOn, sets: [] };
    // Only keep sets from the most recent day for this exercise.
    if (doneOn > last[key].date) last[key] = { date: doneOn, sets: [] };
    if (doneOn === last[key].date) {
      last[key].sets.unshift({ reps: Number(row.reps), weight: Number(row.weight) });
    }
  }

  // Suggestions: one spelling per exercise (the most recent one used).
  const names: string[] = [];
  const seen = new Set<string>();
  for (const row of (data ?? []) as Row[]) {
    const key = String(row.exercise).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(String(row.exercise));
    }
  }
  names.sort((a, b) => a.localeCompare(b));

  return { last, names };
}
