// XP, levels and badge rules (safe to use anywhere). Everything is worked out
// from data the user already logs, so there's nothing extra to enter.

export type Stats = {
  loggedDays: number; // days with at least one food logged
  mealCount: number;
  workouts: number; // workouts with at least one set
  fiveStar: boolean; // any workout rated 5
  completeDays: number; // days that counted toward the streak
  currentStreak: number;
  longestStreak: number;
  bestProteinRun: number; // most days in a row hitting protein
  weighIns: number;
  gained: number; // lb since start
  goalReached: boolean;
};

export const XP_RULES = [
  { label: "Each day with food logged", xp: 10 },
  { label: "Each workout", xp: 20 },
  { label: "Each completed streak day", xp: 30 },
  { label: "Each weigh-in", xp: 5 },
];

export const XP_PER_LEVEL = 500;

export function totalXp(s: Stats) {
  return s.loggedDays * 10 + s.workouts * 20 + s.completeDays * 30 + s.weighIns * 5;
}

export function levelFor(xp: number) {
  return {
    level: Math.floor(xp / XP_PER_LEVEL) + 1,
    intoLevel: xp % XP_PER_LEVEL,
    toNext: XP_PER_LEVEL - (xp % XP_PER_LEVEL),
  };
}

type BadgeDef = {
  id: string;
  emoji: string;
  name: string;
  how: string; // how to earn it
  group: "Streak" | "Gym" | "Food" | "Weight";
  progress: (s: Stats) => [current: number, goal: number];
};

const best = (s: Stats) => Math.max(s.longestStreak, s.currentStreak);

export const BADGES: BadgeDef[] = [
  { id: "first-step", emoji: "👣", name: "First step", how: "Complete your first day", group: "Streak", progress: (s) => [s.completeDays, 1] },
  { id: "on-fire", emoji: "🔥", name: "On fire", how: "Reach a 3-day streak", group: "Streak", progress: (s) => [best(s), 3] },
  { id: "week-warrior", emoji: "⚔️", name: "Week warrior", how: "Reach a 7-day streak", group: "Streak", progress: (s) => [best(s), 7] },
  { id: "unstoppable", emoji: "🚀", name: "Unstoppable", how: "Reach a 30-day streak", group: "Streak", progress: (s) => [best(s), 30] },
  { id: "first-workout", emoji: "🏋️", name: "First workout", how: "Log your first workout", group: "Gym", progress: (s) => [s.workouts, 1] },
  { id: "ten-workouts", emoji: "💪", name: "Regular", how: "Log 10 workouts", group: "Gym", progress: (s) => [s.workouts, 10] },
  { id: "fifty-workouts", emoji: "🦍", name: "Gym rat", how: "Log 50 workouts", group: "Gym", progress: (s) => [s.workouts, 50] },
  { id: "five-star", emoji: "⭐", name: "Five-star session", how: "Rate a workout 5 stars", group: "Gym", progress: (s) => [s.fiveStar ? 1 : 0, 1] },
  { id: "protein-pro", emoji: "🥩", name: "Protein pro", how: "Hit protein 7 days in a row", group: "Food", progress: (s) => [s.bestProteinRun, 7] },
  { id: "hundred-meals", emoji: "🍽️", name: "Hungry", how: "Log 100 foods", group: "Food", progress: (s) => [s.mealCount, 100] },
  { id: "first-weigh-in", emoji: "⚖️", name: "Stepping on", how: "Log your first weigh-in", group: "Weight", progress: (s) => [s.weighIns, 1] },
  { id: "plus-five", emoji: "📈", name: "+5 lb", how: "Gain 5 lb from your start weight", group: "Weight", progress: (s) => [Math.max(0, Math.floor(s.gained * 10) / 10), 5] },
  { id: "goal-reached", emoji: "🏆", name: "Goal reached", how: "Reach your goal weight", group: "Weight", progress: (s) => [s.goalReached ? 1 : 0, 1] },
];

export type BadgeStatus = Omit<BadgeDef, "progress"> & {
  current: number;
  goal: number;
  earnedNow: boolean;
};

export function evaluateBadges(s: Stats): BadgeStatus[] {
  return BADGES.map(({ progress, ...def }) => {
    const [current, goal] = progress(s);
    return { ...def, current: Math.min(current, goal), goal, earnedNow: current >= goal };
  });
}
