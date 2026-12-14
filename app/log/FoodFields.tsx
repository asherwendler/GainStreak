// The name / servings / macro inputs shared by the add and edit forms.
import type { MealEntry } from "@/lib/nutrition";

export default function FoodFields({ meal }: { meal?: MealEntry }) {
  return (
    <>
      <div className="row name-row">
        <label>
          Food
          <input name="name" required maxLength={100} placeholder="e.g. Chicken breast"
            defaultValue={meal?.name} />
        </label>
        <label>
          Servings
          <input name="servings" type="number" step="0.25" min={0.25} max={50} required
            defaultValue={meal?.servings ?? 1} />
        </label>
      </div>
      <p className="muted small">Macros for one serving:</p>
      <div className="row four">
        <label>
          Calories
          <input name="calories" type="number" step="1" min={0} max={10000} required
            defaultValue={meal?.calories} />
        </label>
        <label>
          Protein g
          <input name="protein" type="number" step="0.1" min={0} max={1000} defaultValue={meal?.protein} />
        </label>
        <label>
          Carbs g
          <input name="carbs" type="number" step="0.1" min={0} max={1000} defaultValue={meal?.carbs} />
        </label>
        <label>
          Fat g
          <input name="fat" type="number" step="0.1" min={0} max={1000} defaultValue={meal?.fat} />
        </label>
      </div>
    </>
  );
}
