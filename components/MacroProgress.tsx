// Progress bars: eaten vs target for calories, protein, carbs and fat.
import { fmt, hitStatus, type Macros } from "@/lib/nutrition";
import type { Targets } from "@/lib/targets";

const LABELS = { protein: "Protein", carbs: "Carbs", fat: "Fat" } as const;

export default function MacroProgress({ eaten, targets }: { eaten: Macros; targets: Targets }) {
  return (
    <>
      <section className="card hero">
        <Bar label="Calories" eaten={eaten.calories} target={targets.calories} unit="" big />
      </section>
      <section className="macros">
        {(Object.keys(LABELS) as (keyof typeof LABELS)[]).map((k) => (
          <div key={k} className="card macro">
            <Bar label={LABELS[k]} eaten={eaten[k]} target={targets[k]} unit="g" />
          </div>
        ))}
      </section>
    </>
  );
}

function Bar({ label, eaten, target, unit, big }: {
  label: string; eaten: number; target: number; unit: string; big?: boolean;
}) {
  const status = hitStatus(eaten, target);
  const pct = target > 0 ? Math.min(100, (eaten / target) * 100) : 0;
  const left = Math.round(target - eaten);
  const note =
    status === "hit" ? "On target ✓" : left > 0 ? `${left.toLocaleString()}${unit} to go` : `${(-left).toLocaleString()}${unit} over`;

  return (
    <div className="progress">
      <span className="muted small">{label}</span>
      <p className={big ? "big" : "mid"}>
        {Math.round(eaten).toLocaleString()}
        <span> / {Math.round(target).toLocaleString()}{unit}</span>
      </p>
      <div className="bar" role="progressbar" aria-label={label}
        aria-valuenow={Number(fmt(eaten))} aria-valuemin={0} aria-valuemax={target}>
        <div className={`bar-fill ${status}`} style={{ width: `${pct}%` }} />
      </div>
      <span className={`small status-${status}`}>{note}</span>
    </div>
  );
}
