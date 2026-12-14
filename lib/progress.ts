// Weight trend math (safe to use anywhere).
import { addDays } from "@/lib/dates";

export type WeighIn = { id: number; date: string; weight: number };

const DAY_MS = 86_400_000;
export function daysBetween(a: string, b: string) {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / DAY_MS);
}

function average(nums: number[]) {
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

/** 7-day average for each weigh-in (that day + the 6 days before it). */
export function trendLine(weighIns: WeighIn[]) {
  return weighIns.map((w) => {
    const from = addDays(w.date, -6);
    const window = weighIns.filter((x) => x.date >= from && x.date <= w.date);
    return { date: w.date, weight: average(window.map((x) => x.weight)) };
  });
}

export type PaceCheck =
  | { status: "not-enough-data"; daysNeeded: number }
  | { status: "on-pace" | "slow" | "fast"; actualPerWeek: number; suggestion: number };

/**
 * Compares the last 7 days' average weight with the 7-day average two weeks
 * earlier. "slow" (< 75% of pace) suggests +100 cal, "fast" (> 125%) suggests −100.
 */
export function checkPace(weighIns: WeighIn[], pace: number): PaceCheck {
  if (weighIns.length < 2) return { status: "not-enough-data", daysNeeded: 14 };
  const latest = weighIns[weighIns.length - 1].date;
  const span = daysBetween(weighIns[0].date, latest);
  if (span < 14) return { status: "not-enough-data", daysNeeded: 14 - span };

  const recent = weighIns.filter((w) => w.date > addDays(latest, -7));
  const earlier = weighIns.filter((w) => w.date > addDays(latest, -21) && w.date <= addDays(latest, -14));
  if (recent.length === 0 || earlier.length === 0) return { status: "not-enough-data", daysNeeded: 7 };

  const actualPerWeek = (average(recent.map((w) => w.weight)) - average(earlier.map((w) => w.weight))) / 2;
  const ratio = actualPerWeek / pace;
  if (ratio < 0.75) return { status: "slow", actualPerWeek, suggestion: 100 };
  if (ratio > 1.25) return { status: "fast", actualPerWeek, suggestion: -100 };
  return { status: "on-pace", actualPerWeek, suggestion: 0 };
}

/** Don't suggest again within 14 days of the last change. */
export function canAdjust(adjustedOn: string | null, today: string) {
  return !adjustedOn || daysBetween(adjustedOn, today) >= 14;
}
