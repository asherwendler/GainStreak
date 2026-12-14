// Adding up meals and checking them against targets (safe to use anywhere).

export type Macros = { calories: number; protein: number; carbs: number; fat: number };

export type MealEntry = Macros & {
  id: number;
  name: string;
  servings: number; // macros above are PER SERVING
  source: "manual" | "saved" | "ai";
};

export type SavedFood = Macros & { id: number; name: string };

export const MACRO_KEYS = ["calories", "protein", "carbs", "fat"] as const;

/** A meal's totals = per-serving macros × servings. */
export function mealTotals(m: MealEntry): Macros {
  return {
    calories: m.calories * m.servings,
    protein: m.protein * m.servings,
    carbs: m.carbs * m.servings,
    fat: m.fat * m.servings,
  };
}

export function sumMeals(meals: MealEntry[]): Macros {
  const total = { calories: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of meals) {
    const t = mealTotals(m);
    for (const k of MACRO_KEYS) total[k] += t[k];
  }
  return total;
}

export type HitStatus = "under" | "hit" | "over";

/** "hit" means within 90–110% of the target (the streak rule). */
export function hitStatus(eaten: number, target: number): HitStatus {
  if (target <= 0) return "hit";
  const ratio = eaten / target;
  if (ratio < 0.9) return "under";
  if (ratio > 1.1) return "over";
  return "hit";
}

/** Rounds to 1 decimal and drops ".0". */
export function fmt(n: number) {
  return String(Math.round(n * 10) / 10);
}
