// "Today" in the user's own time zone. The browser saves its time zone in a
// cookie (see components/TimezoneSync.tsx) because Vercel's servers run on UTC.
import { cookies } from "next/headers";
import { io } from "next/cache";

export const TZ_COOKIE = "tz";
const FALLBACK_TZ = "America/Chicago";

function isValidTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export async function getTimeZone() {
  const tz = (await cookies()).get(TZ_COOKIE)?.value;
  return tz && isValidTimeZone(tz) ? tz : FALLBACK_TZ;
}

/** Today's date as YYYY-MM-DD in the user's time zone. */
export async function getToday() {
  const tz = await getTimeZone();
  await io(); // reading the clock: wait for the real request
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function isDateString(s: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(`${s}T00:00:00Z`));
}

/** Adds (or subtracts) days from a YYYY-MM-DD date. */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** "Today", "Yesterday", or e.g. "Thu, Dec 11". */
export function formatDay(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, -1)) return "Yesterday";
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
  }).format(new Date(`${date}T00:00:00Z`));
}

/** The current hour (0–23) in the user's time zone. */
export async function getLocalHour() {
  const tz = await getTimeZone();
  await io();
  return Number(
    new Intl.DateTimeFormat("en-US", { timeZone: tz, hour: "numeric", hourCycle: "h23" }).format(new Date()),
  );
}

/** 0 = Sun ... 6 = Sat for a YYYY-MM-DD date. */
export function weekdayOf(date: string) {
  return new Date(`${date}T00:00:00Z`).getUTCDay();
}
