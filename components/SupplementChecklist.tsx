"use client";
// Tap-to-check supplement list. Checks show instantly, then save in the background.
import { useOptimistic, useTransition } from "react";
import Link from "next/link";
import { toggleSupplement } from "@/app/supplements/actions";
import type { Supplement } from "@/lib/data/supplements";

export default function SupplementChecklist({ supplements, takenIds, date }: {
  supplements: Supplement[]; takenIds: number[]; date: string;
}) {
  const [, startTransition] = useTransition();
  const [taken, setTaken] = useOptimistic(
    new Set(takenIds),
    (current: Set<number>, change: { id: number; on: boolean }) => {
      const next = new Set(current);
      if (change.on) next.add(change.id);
      else next.delete(change.id);
      return next;
    },
  );

  if (supplements.length === 0) {
    return (
      <p className="muted small">
        No supplements yet. <Link href="/profile#supplements" className="link">Add some →</Link>
      </p>
    );
  }

  const done = supplements.filter((s) => taken.has(s.id)).length;

  return (
    <>
      <ul className="checklist">
        {supplements.map((s) => {
          const on = taken.has(s.id);
          return (
            <li key={s.id}>
              <button type="button" className={`check-item ${on ? "on" : ""}`} aria-pressed={on}
                onClick={() =>
                  startTransition(async () => {
                    setTaken({ id: s.id, on: !on });
                    await toggleSupplement(s.id, date, !on);
                  })
                }>
                <span className="box" aria-hidden>{on ? "✓" : ""}</span>
                <span>{s.name}{s.dose && <span className="muted"> · {s.dose}</span>}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="muted small">
        {done}/{supplements.length} taken · <Link href="/profile#supplements" className="link">Edit list</Link>
      </p>
    </>
  );
}
