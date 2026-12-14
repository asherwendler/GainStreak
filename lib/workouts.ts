// Workout types and formatting helpers (safe to use anywhere).

export type WorkoutSet = {
  id: number;
  exercise: string;
  setNumber: number;
  reps: number;
  weight: number; // lb, 0 = bodyweight
};

export type Workout = {
  id: number;
  rating: number | null;
  note: string | null;
  sets: WorkoutSet[];
};

/** A previous session of one exercise, for the "Last time" hint. */
export type LastSession = { date: string; sets: { reps: number; weight: number }[] };

export function formatWeight(w: number) {
  return w === 0 ? "BW" : `${Math.round(w * 10) / 10} lb`;
}

/** "185 lb × 8, 8, 6" when the weight is the same, else "185 lb × 8, 195 lb × 6". */
export function formatSets(sets: { reps: number; weight: number }[]) {
  if (sets.length === 0) return "";
  const same = sets.every((s) => s.weight === sets[0].weight);
  if (same) return `${formatWeight(sets[0].weight)} × ${sets.map((s) => s.reps).join(", ")}`;
  return sets.map((s) => `${formatWeight(s.weight)} × ${s.reps}`).join(", ");
}

/** Groups sets by exercise name (case-insensitive), in the order first logged. */
export function groupByExercise(sets: WorkoutSet[]) {
  const groups = new Map<string, { name: string; sets: WorkoutSet[] }>();
  for (const s of sets) {
    const key = s.exercise.toLowerCase();
    if (!groups.has(key)) groups.set(key, { name: s.exercise, sets: [] });
    groups.get(key)!.sets.push(s);
  }
  return [...groups.values()];
}

export function stars(rating: number) {
  return "★".repeat(rating) + "☆".repeat(5 - rating);
}

/** Cleans up an exercise name: trims and collapses spaces. */
export function cleanExerciseName(name: string) {
  return name.trim().replace(/\s+/g, " ");
}
