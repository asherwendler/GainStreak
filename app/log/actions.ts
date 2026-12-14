"use server";
// Server actions for the food log: add, edit, delete, and saved foods.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDateString } from "@/lib/dates";
import { snapshotDay } from "@/lib/data/streak";
import { aiConfigured, estimateMeal, type EstimatedItem } from "@/lib/ai/estimateMeal";

export type MealFormState = { ok?: boolean; error?: string; message?: string };

const LIMITS = { calories: 10000, protein: 1000, carbs: 1000, fat: 1000 };

/** Reads and checks the food fields shared by the add and edit forms. */
function readFood(fd: FormData) {
  return checkFood({
    name: fd.get("name"),
    servings: fd.get("servings") || 1,
    calories: fd.get("calories"),
    protein: fd.get("protein"),
    carbs: fd.get("carbs"),
    fat: fd.get("fat"),
  });
}

/** Cleans up and checks one food (from a form or from the AI). */
function checkFood(raw: Record<string, unknown>) {
  const name = String(raw.name ?? "").trim();
  const servings = Number(raw.servings || 1);
  const macro = (k: keyof typeof LIMITS) => Math.round(Number(raw[k] || 0) * 10) / 10;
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

// ---------- AI meal entry (Phase 7) ----------

const MAX_ESTIMATES_PER_DAY = 40;

export type EstimateState = {
  error?: string;
  items?: EstimatedItem[];
  note?: string;
  description?: string;
};

/** Sends the description to Claude and returns items for the user to review. Saves nothing. */
export async function estimateMealAction(_prev: EstimateState, fd: FormData): Promise<EstimateState> {
  const description = String(fd.get("description") ?? "").trim();
  if (!description) return { error: "Describe what you ate first." };
  if (description.length > 500) return { error: "Keep it under 500 characters.", description };
  if (!aiConfigured()) {
    return { error: "AI isn't set up yet: add ANTHROPIC_API_KEY to .env.local (and to Vercel).", description };
  }

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return { error: "Please log in again." };

  // Daily cap, so a bug can't run up the API bill.
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("ai_requests")
    .select("id", { count: "exact", head: true })
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_ESTIMATES_PER_DAY) {
    return { error: `You've used all ${MAX_ESTIMATES_PER_DAY} AI estimates for today. Add food by hand for now.`, description };
  }
  await supabase.from("ai_requests").insert({});

  try {
    const { items, note } = await estimateMeal(description);
    const clean = items
      .map((i) => checkFood(i).food)
      .filter((f): f is NonNullable<typeof f> => Boolean(f))
      .map((f) => ({ ...f, name: f.name.slice(0, 100) }));
    if (clean.length === 0) return { error: note || "Couldn't find any food in that.", description };
    return { items: clean, note, description };
  } catch (e) {
    console.error("AI estimate failed:", e);
    return { error: "The AI estimate failed. Try again in a moment.", description };
  }
}

/** Saves the reviewed AI items to the food log. */
export async function addAiMeals(date: string, items: EstimatedItem[]): Promise<MealFormState> {
  if (!isDateString(date)) return { error: "Invalid date." };
  if (!Array.isArray(items) || items.length === 0 || items.length > 20) return { error: "Nothing to add." };

  const foods = [];
  for (const item of items) {
    const { food, error } = checkFood(item as unknown as Record<string, unknown>);
    if (!food) return { error: `${item?.name ?? "An item"}: ${error}` };
    foods.push({ ...food, eaten_on: date, source: "ai" as const });
  }

  await snapshotDay(date);
  const supabase = await createClient();
  const { error } = await supabase.from("meal_logs").insert(foods);
  if (error) return { error: error.message };

  refresh();
  return { ok: true, message: `Added ${foods.length} item${foods.length === 1 ? "" : "s"}.` };
}
