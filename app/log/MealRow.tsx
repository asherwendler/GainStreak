"use client";
import { useActionState, useState } from "react";
import { deleteMeal, updateMeal, type MealFormState } from "./actions";
import { fmt, mealTotals, type MealEntry } from "@/lib/nutrition";
import FoodFields from "./FoodFields";

export default function MealRow({ meal }: { meal: MealEntry }) {
  const [editing, setEditing] = useState(false);
  const [state, action, pending] = useActionState<MealFormState, FormData>(
    async (prev, fd) => {
      const result = await updateMeal(prev, fd);
      if (result.ok) setEditing(false);
      return result;
    },
    {},
  );
  const t = mealTotals(meal);

  if (editing) {
    return (
      <li className="meal editing">
        <form action={action} className="stack">
          <input type="hidden" name="id" value={meal.id} />
          <FoodFields meal={meal} />
          {state.error && <p className="error">{state.error}</p>}
          <div className="row">
            <button type="submit" disabled={pending}>{pending ? "Saving…" : "Save"}</button>
            <button type="button" className="secondary" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="meal">
      <div className="meal-info">
        <strong>
          {meal.name}
          {meal.servings !== 1 && <span className="muted"> × {fmt(meal.servings)}</span>}
          {meal.source === "saved" && <span className="tag">saved</span>}
          {meal.source === "ai" && <span className="tag" title="Estimated by AI">✨ AI</span>}
        </strong>
        <span className="muted small">
          {Math.round(t.calories)} cal · P {fmt(t.protein)}g · C {fmt(t.carbs)}g · F {fmt(t.fat)}g
        </span>
      </div>
      <div className="meal-actions">
        <button type="button" className="link" onClick={() => setEditing(true)}>Edit</button>
        <form action={deleteMeal}>
          <input type="hidden" name="id" value={meal.id} />
          <button type="submit" className="link danger" aria-label={`Delete ${meal.name}`}>Delete</button>
        </form>
      </div>
    </li>
  );
}
