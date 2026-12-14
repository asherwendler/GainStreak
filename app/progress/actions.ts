"use server";
// Server actions for weigh-ins and the calorie adjustment.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { addDays, getToday, isDateString } from "@/lib/dates";
import { canAdjust, checkPace } from "@/lib/progress";
import { getWeighIns } from "@/lib/data/weighins";
import { getUserAndProfile } from "@/lib/data/profile";
import { refreshTodayTargets } from "@/lib/data/streak";

export type WeighInState = { ok?: boolean; error?: string; message?: string };

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** Keeps the profile's "Now" weight equal to the latest weigh-in. */
async function syncCurrentWeight(supabase: Supabase, userId: string) {
  const { data } = await supabase
    .from("weigh_ins")
    .select("weight")
    .order("weighed_on", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (data) {
    await supabase.from("profiles").update({ current_weight: Number(data.weight) }).eq("id", userId);
  }
}

export async function saveWeighIn(_prev: WeighInState, fd: FormData): Promise<WeighInState> {
  const date = String(fd.get("date") ?? "");
  const weight = Number(fd.get("weight"));
  const today = await getToday();
  // Allow tomorrow too, in case the browser's day is ahead of the saved time zone.
  if (!isDateString(date) || date > addDays(today, 1)) return { error: "Pick a date that isn't in the future." };
  if (!(weight >= 60 && weight <= 600)) return { error: "Weight must be between 60 and 600 lb." };

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) return { error: "Please log in again." };

  // One weigh-in per day: saving again replaces that day's weight.
  const { error } = await supabase
    .from("weigh_ins")
    .upsert({ user_id: user.id, weighed_on: date, weight: Math.round(weight * 10) / 10 }, { onConflict: "user_id,weighed_on" });
  if (error) return { error: error.message };

  await syncCurrentWeight(supabase, user.id);
  await refreshTodayTargets();
  refresh();
  return { ok: true, message: `Saved ${Math.round(weight * 10) / 10} lb.` };
}

export async function deleteWeighIn(fd: FormData) {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return;
  await supabase.from("weigh_ins").delete().eq("id", Number(fd.get("id")));
  await syncCurrentWeight(supabase, userData.user.id);
  await refreshTodayTargets();
  refresh();
}

/** Applies the +100 / −100 suggestion (re-checked on the server). */
export async function applyAdjustment() {
  const { user, profile } = await getUserAndProfile();
  if (!user || !profile) return;
  const today = await getToday();
  if (!canAdjust(profile.adjusted_on, today)) return;
  const check = checkPace(await getWeighIns(), profile.pace);
  if (check.status !== "slow" && check.status !== "fast") return;

  const next = Math.max(-1000, Math.min(1000, profile.calorie_adjustment + check.suggestion));
  const supabase = await createClient();
  await supabase.from("profiles").update({ calorie_adjustment: next, adjusted_on: today }).eq("id", user.id);
  await refreshTodayTargets();
  refresh();
}

export async function resetAdjustment() {
  const { user } = await getUserAndProfile();
  if (!user) return;
  const supabase = await createClient();
  await supabase.from("profiles").update({ calorie_adjustment: 0, adjusted_on: null }).eq("id", user.id);
  await refreshTodayTargets();
  refresh();
}
