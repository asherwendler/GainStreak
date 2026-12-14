"use client";
import { useActionState } from "react";
import { saveRating, type WorkoutFormState } from "./actions";

export default function RatingForm({ date, rating, note }: { date: string; rating: number | null; note: string | null }) {
  const [state, action, pending] = useActionState<WorkoutFormState, FormData>(saveRating, {});

  return (
    <form action={action} className="stack">
      <input type="hidden" name="date" value={date} />
      <fieldset>
        <legend>How did it feel?</legend>
        <div className="stars">
          {/* Listed 5→1 so CSS can light up the chosen star and the ones before it. */}
          {[5, 4, 3, 2, 1].map((n) => (
            <label key={n} className="star" title={`${n} star${n > 1 ? "s" : ""}`}>
              <input type="radio" name="rating" value={n} required defaultChecked={rating === n} />
              <span aria-hidden>★</span>
              <span className="sr-only">{n} star{n > 1 ? "s" : ""}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Note (optional)
        <input name="note" maxLength={500} placeholder="e.g. felt strong, new PR on bench"
          defaultValue={note ?? ""} />
      </label>
      {state.error && <p className="error">{state.error}</p>}
      {state.message && <p className="success">{state.message}</p>}
      <button type="submit" disabled={pending}>{pending ? "Saving…" : rating ? "Update rating" : "Finish workout"}</button>
    </form>
  );
}
