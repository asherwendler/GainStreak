// Loads the user's weigh-ins, oldest first (server only).
import { createClient } from "@/lib/supabase/server";
import type { WeighIn } from "@/lib/progress";

export async function getWeighIns(): Promise<WeighIn[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("weigh_ins")
    .select("id, weighed_on, weight")
    .order("weighed_on", { ascending: true })
    .limit(1000);
  if (error) throw new Error(error.message);
  return (data ?? []).map((r) => ({ id: Number(r.id), date: String(r.weighed_on), weight: Number(r.weight) }));
}
