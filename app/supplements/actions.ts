"use server";
// Server actions for supplements.
import { refresh } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isDateString } from "@/lib/dates";

export type SupplementState = { ok?: boolean; error?: string };

export async function addSupplement(_prev: SupplementState, fd: FormData): Promise<SupplementState> {
  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  const dose = String(fd.get("dose") ?? "").trim() || null;
  if (!name || name.length > 60) return { error: "Enter a name (up to 60 characters)." };
  if (dose && dose.length > 40) return { error: "Dose can be up to 40 characters." };

  const supabase = await createClient();
  const { error } = await supabase.from("supplements").insert({ name, dose });
  if (error) {
    return { error: error.code === "23505" ? `${name} is already on your list.` : error.message };
  }
  refresh();
  return { ok: true };
}

/** Hides a supplement from the checklist but keeps its history. */
export async function removeSupplement(fd: FormData) {
  const supabase = await createClient();
  await supabase.from("supplements").update({ active: false }).eq("id", Number(fd.get("id")));
  refresh();
}

/** Checks or unchecks a supplement for a day. */
export async function toggleSupplement(id: number, date: string, taken: boolean) {
  if (!isDateString(date)) return;
  const supabase = await createClient();
  if (taken) {
    // Ignore "already checked" (e.g. a double tap).
    await supabase
      .from("supplement_logs")
      .upsert({ supplement_id: id, taken_on: date }, { onConflict: "supplement_id,taken_on", ignoreDuplicates: true });
  } else {
    await supabase.from("supplement_logs").delete().eq("supplement_id", id).eq("taken_on", date);
  }
  refresh();
}
