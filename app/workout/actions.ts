"use server";
// Server actions for the workout log.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDateString } from "@/lib/dates";
import { cleanExerciseName } from "@/lib/workouts";
import { snapshotDay } from "@/lib/data/streak";

export type WorkoutFormState = { ok?: boolean; error?: string; message?: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;

function readSet(fd: FormData) {
  const reps = Number(fd.get("reps"));
  const weight = Number(fd.get("weight") || 0);
  if (!Number.isInteger(reps) || reps < 1 || reps > 200) return { error: "Reps must be a whole number from 1 to 200." };
  if (!(weight >= 0 && weight <= 2000)) return { error: "Weight must be 0–2000 lb (0 = bodyweight)." };
  return { reps, weight };
}

/** Finds the workout for a day, creating it if needed. Returns its id. */
async function ensureWorkout(supabase: Supabase, date: string) {
  const find = () => supabase.from("workouts").select("id").eq("done_on", date).maybeSingle();
  const { data: existing } = await find();
  if (existing) return Number(existing.id);

  const { data, error } = await supabase.from("workouts").insert({ done_on: date }).select("id").single();
  if (data) return Number(data.id);
  // Two clicks at once: the other one created it.
  const { data: retry } = await find();
  if (retry) return Number(retry.id);
  throw new Error(error?.message ?? "Couldn't create workout.");
}

/** Escapes % and _ so a name can be matched exactly with ilike. */
function escapeLike(s: string) {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export async function addSet(_prev: WorkoutFormState, fd: FormData): Promise<WorkoutFormState> {
  const date = String(fd.get("date") ?? "");
  if (!isDateString(date)) return { error: "Invalid date." };
  let exercise = cleanExerciseName(String(fd.get("exercise") ?? ""));
  if (!exercise || exercise.length > 60) return { error: "Enter an exercise name (up to 60 characters)." };
  const set = readSet(fd);
  if ("error" in set) return { error: set.error };

  await snapshotDay(date);
  const supabase = await createClient();

  // Reuse the spelling you've used before ("bench press" -> "Bench Press").
  const { data: match } = await supabase
    .from("workout_sets")
    .select("exercise")
    .ilike("exercise", escapeLike(exercise))
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (match) exercise = String(match.exercise);

  let workoutId: number;
  try {
    workoutId = await ensureWorkout(supabase, date);
  } catch (e) {
    return { error: (e as Error).message };
  }

  const { count } = await supabase
    .from("workout_sets")
    .select("id", { count: "exact", head: true })
    .eq("workout_id", workoutId)
    .ilike("exercise", escapeLike(exercise));

  const { error } = await supabase.from("workout_sets").insert({
    workout_id: workoutId,
    exercise,
    set_number: Math.min(100, (count ?? 0) + 1),
    reps: set.reps,
    weight: set.weight,
  });
  if (error) return { error: error.message };

  refresh();
  return { ok: true };
}

export async function updateSet(_prev: WorkoutFormState, fd: FormData): Promise<WorkoutFormState> {
  const set = readSet(fd);
  if ("error" in set) return { error: set.error };
  const supabase = await createClient();
  const { error } = await supabase.from("workout_sets").update(set).eq("id", Number(fd.get("id")));
  if (error) return { error: error.message };
  refresh();
  return { ok: true };
}

export async function deleteSet(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("workout_sets").delete().eq("id", Number(fd.get("id")));
  refresh();
}

export async function saveRating(_prev: WorkoutFormState, fd: FormData): Promise<WorkoutFormState> {
  const date = String(fd.get("date") ?? "");
  if (!isDateString(date)) return { error: "Invalid date." };
  const rating = Number(fd.get("rating"));
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { error: "Pick 1 to 5 stars." };
  const note = String(fd.get("note") ?? "").trim().slice(0, 500) || null;

  const supabase = await createClient();
  const { error } = await supabase.from("workouts").update({ rating, note }).eq("done_on", date);
  if (error) return { error: error.message };
  refresh();
  return { ok: true, message: "Workout saved. Nice work! 💪" };
}
