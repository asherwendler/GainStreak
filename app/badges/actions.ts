"use server";
// Marks newly earned badges as seen so the pop-up doesn't show again.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function markBadgesSeen() {
  const supabase = await createClient();
  await supabase.from("user_badges").update({ seen: true }).eq("seen", false);
  refresh();
}
