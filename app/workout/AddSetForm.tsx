"use client";
// "+ Add set" for an exercise: starts with the previous set's numbers.
import { useActionState } from "react";
import { addSet, type WorkoutFormState } from "./actions";

export default function AddSetForm({ date, exercise, reps, weight }: {
  date: string; exercise: string; reps: number; weight: number;
}) {
  const [state, action, pending] = useActionState<WorkoutFormState, FormData>(addSet, {});

  return (
    <form action={action} className="add-set">
      <input type="hidden" name="date" value={date} />
      <input type="hidden" name="exercise" value={exercise} />
      <input name="weight" type="number" step="0.5" min={0} max={2000} defaultValue={weight}
        aria-label={`${exercise} weight in lb`} />
      <span className="muted">lb ×</span>
      <input name="reps" type="number" step="1" min={1} max={200} required defaultValue={reps}
        aria-label={`${exercise} reps`} />
      <button type="submit" disabled={pending} className="small-btn">+ Set</button>
      {state.error && <p className="error small">{state.error}</p>}
    </form>
  );
}
