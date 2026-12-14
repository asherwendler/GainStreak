"use client";
import { useActionState } from "react";
import { saveWeighIn, type WeighInState } from "@/app/progress/actions";

/** Weight entry. With `pickDate`, the user can also choose the day (for back-filling). */
export default function WeighInForm({ date, current, pickDate }: {
  date: string; current?: number; pickDate?: boolean;
}) {
  const [state, action, pending] = useActionState<WeighInState, FormData>(saveWeighIn, {});

  return (
    <form action={action} className="stack">
      <div className="weigh-row">
        {pickDate ? (
          <label>
            Date
            <input name="date" type="date" required defaultValue={date} max={date} />
          </label>
        ) : (
          <input type="hidden" name="date" value={date} />
        )}
        <label>
          Weight (lb)
          <input name="weight" type="number" step="0.1" min={60} max={600} required
            defaultValue={current} placeholder="e.g. 181.4" />
        </label>
        <button type="submit" disabled={pending}>{pending ? "Saving…" : current && !pickDate ? "Update" : "Save"}</button>
      </div>
      {state.error && <p className="error">{state.error}</p>}
      {state.message && <p className="success">{state.message}</p>}
    </form>
  );
}
