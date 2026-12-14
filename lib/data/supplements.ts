// Loads the user's supplements and which were taken on a day (server only).
import { createClient } from "@/lib/supabase/server";

export type Supplement = { id: number; name: string; dose: string | null };

export async function getSupplements(): Promise<Supplement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("supplements")
    .select("id, name, dose")
    .eq("active", true)
    .order("created_at");
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ id: Number(r.id), name: String(r.name), dose: r.dose ?? null }));
}

export async function getTakenIds(date: string): Promise<number[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("supplement_logs").select("supplement_id").eq("taken_on", date);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => Number(r.supplement_id));
}
