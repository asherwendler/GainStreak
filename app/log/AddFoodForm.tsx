"use client";
import { useActionState } from "react";
import { addMeal, type MealFormState } from "./actions";
import FoodFields from "./FoodFields";

export default function AddFoodForm({ date }: { date: string }) {
  const [state, action, pending] = useActionState<MealFormState, FormData>(addMeal, {});

  return (
    <form action={action} className="stack">
      <input type="hidden" name="date" value={date} />
      <FoodFields />
      <label className="check">
        <input type="checkbox" name="save_favorite" />
        <span>Save as a favorite for one-tap logging</span>
      </label>
      {state.error && <p className="error">{state.error}</p>}
      {state.message && <p className="success">{state.message}</p>}
      <button type="submit" disabled={pending}>{pending ? "Adding…" : "Add food"}</button>
    </form>
  );
}
