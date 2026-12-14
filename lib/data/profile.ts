// Loads the signed-in user's profile from Supabase (server only).
import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/lib/targets";

export async function getUserAndProfile() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { user: null, profile: null, error: null };

  const { data, error } = await supabase
    .from("profiles")
    .select("height_in, age, sex, start_weight, current_weight, goal_weight, pace, activity, gym_days")
    .eq("id", user.id)
    .maybeSingle();

  // Supabase returns numeric columns as strings; convert them to numbers.
  const profile: Profile | null = data
    ? {
        ...data,
        start_weight: Number(data.start_weight),
        current_weight: Number(data.current_weight),
        goal_weight: Number(data.goal_weight),
        pace: Number(data.pace),
        gym_days: data.gym_days ?? [],
      }
    : null;

  return { user, profile, error: error?.message ?? null };
}
