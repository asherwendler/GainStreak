"use server";
// Server actions for the food log: add, edit, delete, and saved foods.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDateString } from "@/lib/dates";
import { snapshotDay } from "@/lib/data/streak";

export type MealFormState = { ok?: boolean; error?: string; message?: string };

const LIMITS = { calories: 10000, protein: 1000, carbs: 1000, fat: 1000 };

/** Reads and checks the food fields shared by the add and edit forms. */
function readFood(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  const servings = Number(fd.get("servings") || 1);
  const macro = (k: keyof typeof LIMITS) => Number(fd.get(k) || 0);
  const food = {
    name,
    servings,
    calories: macro("calories"),
    protein: macro("protein"),
    carbs: macro("carbs"),
    fat: macro("fat"),
  };

  if (!name || name.length > 100) return { error: "Give the food a name (up to 100 characters)." };
  if (!(servings > 0 && servings <= 50)) return { error: "Servings must be between 0.1 and 50." };
  for (const k of Object.keys(LIMITS) as (keyof typeof LIMITS)[]) {
    if (!(food[k] >= 0 && food[k] <= LIMITS[k])) return { error: `${k} must be between 0 and ${LIMITS[k]}.` };
  }
  return { food };
}

function readDate(fd: FormData) {
  const date = String(fd.get("date") ?? "");
  return isDateString(date) ? date : null;
}

export async function addMeal(_prev: MealFormState, fd: FormData): Promise<MealFormState> {
  const date = readDate(fd);
  if (!date) return { error: "Invalid date." };
  const { food, error } = readFood(fd);
  if (!food) return { error };

  await snapshotDay(date);
  const supabase = await createClient();
  const { error: insertError } = await supabase
    .from("meal_logs")
    .insert({ ...food, eaten_on: date, source: "manual" });
  if (insertError) return { error: insertError.message };

  // Optionally remember it as a saved food (macros per serving).
  if (fd.get("save_favorite") === "on") {
    const { name, calories, protein, carbs, fat } = food;
    const { data: saved } = await supabase.from("saved_foods").select("id, name");
    const existing = saved?.find((s) => String(s.name).toLowerCase() === name.toLowerCase());
    const values = { name, calories, protein, carbs, fat };
    const { error: saveError } = existing
      ? await supabase.from("saved_foods").update(values).eq("id", existing.id)
      : await supabase.from("saved_foods").insert(values);
    if (saveError) return { error: `Added, but couldn't save favorite: ${saveError.message}` };
  }

  refresh();
  return { ok: true, message: `Added ${food.name}.` };
}

export async function updateMeal(_prev: MealFormState, fd: FormData): Promise<MealFormState> {
  const id = Number(fd.get("id"));
  const { food, error } = readFood(fd);
  if (!food) return { error };

  const supabase = await createClient();
  const { error: updateError } = await supabase.from("meal_logs").update(food).eq("id", id);
  if (updateError) return { error: updateError.message };

  refresh();
  return { ok: true };
}

export async function deleteMeal(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("meal_logs").delete().eq("id", Number(fd.get("id")));
  refresh();
}

export async function logSavedFood(fd: FormData) {
  const date = readDate(fd);
  if (!date) return;
  await snapshotDay(date);
  const supabase = await createClient();
  const { data: food } = await supabase
    .from("saved_foods")
    .select("name, calories, protein, carbs, fat")
    .eq("id", Number(fd.get("id")))
    .maybeSingle();
  if (!food) return;
  await supabase.from("meal_logs").insert({ ...food, servings: 1, eaten_on: date, source: "saved" });
  refresh();
}

export async function deleteSavedFood(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("saved_foods").delete().eq("id", Number(fd.get("id")));
  refresh();
}
