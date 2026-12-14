// ← Today → arrows for pages that show one day at a time.
import Link from "next/link";
import { addDays, formatDay } from "@/lib/dates";

export default function DayNav({ basePath, date, today }: { basePath: string; date: string; today: string }) {
  return (
    <nav className="daynav" aria-label="Choose day">
      <Link href={`${basePath}?date=${addDays(date, -1)}`} className="daybtn" aria-label="Previous day">←</Link>
      <strong>{formatDay(date, today)}</strong>
      {date < today ? (
        <Link href={`${basePath}?date=${addDays(date, 1)}`} className="daybtn" aria-label="Next day">→</Link>
      ) : (
        <span className="daybtn disabled" aria-hidden>→</span>
      )}
    </nav>
  );
}
