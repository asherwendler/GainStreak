// Loads the numbers behind XP and badges, and records newly earned badges (server only).
import { createClient } from "@/lib/supabase/server";
import { addDays } from "@/lib/dates";
import type { Profile } from "@/lib/targets";
import type { StreakData } from "@/lib/data/streak";
import { evaluateBadges, levelFor, totalXp, type BadgeStatus, type Stats } from "@/lib/badges";

export type EarnedBadge = BadgeStatus & { earned: boolean; earnedOn: string | null; seen: boolean };

export type Achievements = {
  stats: Stats;
  xp: number;
  level: ReturnType<typeof levelFor>;
  badges: EarnedBadge[];
  newBadges: EarnedBadge[]; // earned but the pop-up hasn't been dismissed yet
};

/** Longest run of consecutive dates in a sorted list. */
function longestRun(sortedDates: string[]) {
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sortedDates) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1;
    best = Math.max(best, run);
    prev = d;
  }
  return best;
}

export async function getAchievements(profile: Profile, streak: StreakData, today: string): Promise<Achievements> {
  const supabase = await createClient();
  const [mealsRes, workoutsRes, weighRes, badgeRes] = await Promise.all([
    supabase.from("meal_logs").select("eaten_on").limit(50000),
    supabase.from("workouts").select("rating, workout_sets (count)").limit(10000),
    supabase.from("weigh_ins").select("id", { count: "exact", head: true }),
    supabase.from("user_badges").select("badge_id, earned_on, seen"),
  ]);
  for (const r of [mealsRes, workoutsRes, weighRes, badgeRes]) if (r.error) throw new Error(r.error.message);

  const meals = mealsRes.data ?? [];
  const workouts = (workoutsRes.data ?? []).filter(
    (w) => ((w.workout_sets as { count: number }[] | null)?.[0]?.count ?? 0) > 0,
  );
  const days = [...streak.days.values()];
  const proteinDays = days.filter((d) => d.macros.protein === "hit").map((d) => d.date).sort();

  const stats: Stats = {
    loggedDays: new Set(meals.map((m) => m.eaten_on)).size,
    mealCount: meals.length,
    workouts: workouts.length,
    fiveStar: workouts.some((w) => w.rating === 5),
    completeDays: days.filter((d) => d.complete).length,
    currentStreak: streak.current,
    longestStreak: streak.longest,
    bestProteinRun: longestRun(proteinDays),
    weighIns: weighRes.count ?? 0,
    gained: profile.current_weight - profile.start_weight,
    goalReached: profile.goal_weight > profile.start_weight && profile.current_weight >= profile.goal_weight,
  };

  // Save any badge earned for the first time. Badges are never taken away.
  const saved = new Map((badgeRes.data ?? []).map((b) => [b.badge_id as string, b]));
  const evaluated = evaluateBadges(stats);
  const fresh = evaluated.filter((b) => b.earnedNow && !saved.has(b.id));
  if (fresh.length > 0) {
    await supabase.from("user_badges").upsert(
      fresh.map((b) => ({ badge_id: b.id, earned_on: today, seen: false })),
      { onConflict: "user_id,badge_id", ignoreDuplicates: true },
    );
    for (const b of fresh) saved.set(b.id, { badge_id: b.id, earned_on: today, seen: false });
  }

  const badges: EarnedBadge[] = evaluated.map((b) => {
    const row = saved.get(b.id);
    return {
      ...b,
      earned: Boolean(row),
      earnedOn: row ? String(row.earned_on) : null,
      seen: row ? Boolean(row.seen) : true,
      current: row ? b.goal : b.current,
    };
  });

  const xp = totalXp(stats);
  return { stats, xp, level: levelFor(xp), badges, newBadges: badges.filter((b) => b.earned && !b.seen) };
}
