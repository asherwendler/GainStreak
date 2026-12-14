"use client";
import { useActionState, useState } from "react";
import { addSet, type WorkoutFormState } from "./actions";
import { cleanExerciseName, formatSets, type LastSession } from "@/lib/workouts";

export default function AddExerciseForm({ date, names, last, lastLabel }: {
  date: string;
  names: string[];
  last: Record<string, LastSession>;
  lastLabel: Record<string, string>; // date -> "Thu, Dec 11"
}) {
  const [name, setName] = useState("");
  const [state, action, pending] = useActionState<WorkoutFormState, FormData>(
    async (prev, fd) => {
      const result = await addSet(prev, fd);
      if (result.ok) setName(""); // clear only after it saved
      return result;
    },
    {},
  );
  const hint = last[cleanExerciseName(name).toLowerCase()];

  return (
    <form action={action} className="stack">
      <input type="hidden" name="date" value={date} />
      <label>
        Exercise
        <input name="exercise" list="exercise-names" required maxLength={60}
          placeholder="e.g. Bench Press" autoComplete="off"
          value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <datalist id="exercise-names">
        {names.map((n) => <option key={n} value={n} />)}
      </datalist>
      {hint && (
        <p className="hint">Last time ({lastLabel[hint.date]}): {formatSets(hint.sets)}</p>
      )}
      <div className="row">
        <label>
          Weight (lb)
          <input name="weight" type="number" step="0.5" min={0} max={2000}
            placeholder="0 = bodyweight" />
        </label>
        <label>
          Reps
          <input name="reps" type="number" step="1" min={1} max={200} required />
        </label>
      </div>
      {state.error && <p className="error">{state.error}</p>}
      <button type="submit" disabled={pending}>{pending ? "Adding…" : "Add exercise"}</button>
    </form>
  );
}
