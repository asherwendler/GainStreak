// Daily calorie and macro targets for gaining weight.

export type Sex = "male" | "female";
export type Activity = "sedentary" | "light" | "moderate" | "very" | "extra";

export type Profile = {
  height_in: number;
  age: number;
  sex: Sex;
  start_weight: number;
  current_weight: number;
  goal_weight: number;
  pace: number; // lb per week
  activity: Activity;
  gym_days: number[]; // 0 = Sun ... 6 = Sat
  calorie_adjustment: number; // accepted "off pace" nudge, e.g. +100
  adjusted_on: string | null; // when it was last changed
};

export type Targets = {
  maintenance: number;
  surplus: number;
  adjustment: number;
  calories: number;
  protein: number; // grams
  carbs: number; // grams
  fat: number; // grams
  weeksToGoal: number;
};

export const ACTIVITY_LEVELS: { value: Activity; label: string; multiplier: number }[] = [
  { value: "sedentary", label: "Sedentary — desk job, little exercise", multiplier: 1.2 },
  { value: "light", label: "Light — exercise 1–3 days/week", multiplier: 1.375 },
  { value: "moderate", label: "Moderate — exercise 3–5 days/week", multiplier: 1.55 },
  { value: "very", label: "Very active — hard exercise 6–7 days/week", multiplier: 1.725 },
  { value: "extra", label: "Extra active — physical job + training", multiplier: 1.9 },
];

export const PACES = [0.25, 0.5, 0.75, 1];

export const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const LB_TO_KG = 0.453592;
const IN_TO_CM = 2.54;
const CALORIES_PER_LB = 3500;

export function calculateTargets(p: Profile): Targets {
  const kg = p.current_weight * LB_TO_KG;
  const cm = p.height_in * IN_TO_CM;

  // Mifflin-St Jeor: calories burned at complete rest.
  const bmr = 10 * kg + 6.25 * cm - 5 * p.age + (p.sex === "male" ? 5 : -161);
  const multiplier = ACTIVITY_LEVELS.find((a) => a.value === p.activity)?.multiplier ?? 1.2;
  const maintenance = bmr * multiplier;

  // Extra calories per day to gain `pace` lb per week.
  const surplus = (p.pace * CALORIES_PER_LB) / 7;
  const adjustment = p.calorie_adjustment ?? 0;
  const calories = Math.round((maintenance + surplus + adjustment) / 10) * 10;

  const protein = Math.round(p.current_weight); // 1 g per lb
  const fat = Math.round((calories * 0.25) / 9); // 25% of calories, 9 kcal per gram
  const carbs = Math.max(0, Math.round((calories - protein * 4 - fat * 9) / 4)); // the rest

  const toGain = Math.max(0, p.goal_weight - p.current_weight);
  const weeksToGoal = Math.ceil(toGain / p.pace);

  return {
    maintenance: Math.round(maintenance),
    surplus: Math.round(surplus),
    adjustment,
    calories,
    protein,
    carbs,
    fat,
    weeksToGoal,
  };
}

export function formatHeight(inches: number) {
  return `${Math.floor(inches / 12)}′${inches % 12}″`;
}
