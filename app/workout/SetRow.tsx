"use client";
import { useActionState, useState } from "react";
import { deleteSet, updateSet, type WorkoutFormState } from "./actions";
import { formatWeight, type WorkoutSet } from "@/lib/workouts";

export default function SetRow({ set, index }: { set: WorkoutSet; index: number }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<WorkoutFormState, FormData>(
    async (prev, fd) => {
      const result = await updateSet(prev, fd);
      if (result.ok) setEditing(false);
      return result;
    },
    {},
  );

  if (editing) {
    return (
      <li className="set">
        <form action={action} className="add-set">
          <input type="hidden" name="id" value={set.id} />
          <span className="set-num">{index}</span>
          <input name="weight" type="number" step="0.5" min={0} max={2000} defaultValue={set.weight} aria-label="Weight in lb" />
          <span className="muted">lb ×</span>
          <input name="reps" type="number" step="1" min={1} max={200} required defaultValue={set.reps} aria-label="Reps" />
          <button type="submit" disabled={pending} className="small-btn">Save</button>
          <button type="button" className="link" onClick={() => setEditing(false)}>Cancel</button>
          {state.error && <p className="error small">{state.error}</p>}
        </form>
      </li>
    );
  }

  return (
    <li className="set">
      <span className="set-num">{index}</span>
      <span className="set-text">{formatWeight(set.weight)} × {set.reps}</span>
      <span className="meal-actions">
        <button type="button" className="link" onClick={() => setEditing(true)}>Edit</button>
        <form action={deleteSet}>
          <input type="hidden" name="id" value={set.id} />
          <button type="submit" className="link danger" aria-label={`Delete set ${index}`}>Delete</button>
        </form>
      </span>
    </li>
  );
}
