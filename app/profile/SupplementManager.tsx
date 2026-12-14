"use client";
import { useActionState } from "react";
import { addSupplement, removeSupplement, type SupplementState } from "@/app/supplements/actions";
import type { Supplement } from "@/lib/data/supplements";

const COMMON = [
  { name: "Creatine", dose: "5 g" },
  { name: "Multivitamin", dose: "1 tablet" },
  { name: "Fish oil", dose: "1 g" },
  { name: "Vitamin D", dose: "2000 IU" },
  { name: "Protein powder", dose: "1 scoop" },
];

export default function SupplementManager({ supplements }: { supplements: Supplement[] }) {
  const [state, action, pending] = useActionState<SupplementState, FormData>(addSupplement, {});
  const have = new Set(supplements.map((s) => s.name.toLowerCase()));
  const suggestions = COMMON.filter((c) => !have.has(c.name.toLowerCase()));

  return (
    <div className="stack">
      {supplements.length > 0 ? (
        <ul className="meals">
          {supplements.map((s) => (
            <li key={s.id} className="meal">
              <span><strong>{s.name}</strong>{s.dose && <span className="muted"> · {s.dose}</span>}</span>
              <form action={removeSupplement}>
                <input type="hidden" name="id" value={s.id} />
                <button type="submit" className="link danger" aria-label={`Remove ${s.name}`}>Remove</button>
              </form>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">Your list is empty.</p>
      )}

      {suggestions.length > 0 && (
        <div className="chips">
          {suggestions.map((c) => (
            <form key={c.name} action={action} className="chip">
              <input type="hidden" name="name" value={c.name} />
              <input type="hidden" name="dose" value={c.dose} />
              <button type="submit" className="chip-add" disabled={pending}>+ {c.name}</button>
            </form>
          ))}
        </div>
      )}

      <form action={action} className="row name-row">
        <label>
          Add your own
          <input name="name" maxLength={60} required placeholder="e.g. Ashwagandha" />
        </label>
        <label>
          Dose
          <input name="dose" maxLength={40} placeholder="optional" />
        </label>
        <button type="submit" disabled={pending} className="span-2">Add supplement</button>
      </form>
      {state.error && <p className="error">{state.error}</p>}
    </div>
  );
}
