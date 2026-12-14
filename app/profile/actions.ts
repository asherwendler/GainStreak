"use server";
// Saves the profile form to Supabase.
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ACTIVITY_LEVELS, PACES } from "@/lib/targets";
import { refreshTodayTargets } from "@/lib/data/streak";

export type ProfileState = { error?: string };

export async function saveProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const num = (name: string) => Number(formData.get(name));

  const feet = num("feet");
  const inches = num("inches");
  const height_in = feet * 12 + inches;
  const age = num("age");
  const sex = String(formData.get("sex"));
  const current_weight = num("current_weight");
  const goal_weight = num("goal_weight");
  const pace = num("pace");
  const activity = String(formData.get("activity"));
  const gym_days = formData.getAll("gym_days").map(Number);

  // Check the inputs before saving.
  if (!Number.isFinite(height_in) || height_in < 48 || height_in > 96)
    return { error: "Height must be between 4′0″ and 8′0″." };
  if (!Number.isInteger(age) || age < 13 || age > 100) return { error: "Age must be between 13 and 100." };
  if (sex !== "male" && sex !== "female") return { error: "Pick a sex for the calorie formula." };
  if (!(current_weight >= 60 && current_weight <= 600)) return { error: "Current weight must be 60–600 lb." };
  if (!(goal_weight >= 60 && goal_weight <= 600)) return { error: "Goal weight must be 60–600 lb." };
  if (goal_weight <= current_weight)
    return { error: "GainStreak is for gaining — set a goal weight above your current weight." };
  if (!PACES.includes(pace)) return { error: "Pick a pace." };
  if (!ACTIVITY_LEVELS.some((a) => a.value === activity)) return { error: "Pick an activity level." };
  if (gym_days.length === 0) return { error: "Pick at least one gym day." };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/login");

  const { data: existing } = await supabase
    .from("profiles")
    .select("start_weight")
    .eq("id", user.id)
    .maybeSingle();

  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    height_in,
    age,
    sex,
    // Starting weight is remembered from the first time the profile is saved.
    start_weight: existing?.start_weight ?? current_weight,
    current_weight,
    goal_weight,
    pace,
    activity,
    gym_days,
    updated_at: new Date().toISOString(),
  });

  if (error) return { error: error.message };
  await refreshTodayTargets();
  redirect("/");
}
