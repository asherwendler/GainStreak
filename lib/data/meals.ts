// Loads meals and saved foods for the signed-in user (server only).
import { createClient } from "@/lib/supabase/server";
import type { MealEntry, SavedFood } from "@/lib/nutrition";

type Row = Record<string, unknown>;
const n = (v: unknown) => Number(v ?? 0);

export async function getMeals(date: string): Promise<MealEntry[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("meal_logs")
    .select("id, name, servings, calories, protein, carbs, fat, source")
    .eq("eaten_on", date)
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Row) => ({
    id: n(r.id),
    name: String(r.name),
    servings: n(r.servings),
    calories: n(r.calories),
    protein: n(r.protein),
    carbs: n(r.carbs),
    fat: n(r.fat),
    source: r.source as MealEntry["source"],
  }));
}

export async function getSavedFoods(): Promise<SavedFood[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("saved_foods")
    .select("id, name, calories, protein, carbs, fat")
    .order("name");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r: Row) => ({
    id: n(r.id),
    name: String(r.name),
    calories: n(r.calories),
    protein: n(r.protein),
    carbs: n(r.carbs),
    fat: n(r.fat),
  }));
}
