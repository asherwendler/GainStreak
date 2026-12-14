"use client";
// "Describe your meal" box: Claude estimates macros, you review and edit, then add.
import { useActionState, useState, useTransition } from "react";
import { addAiMeals, estimateMealAction, type EstimateState } from "./actions";
import type { EstimatedItem } from "@/lib/ai/estimateMeal";

const FIELDS = [
  { key: "servings", label: "Servings", step: "0.25" },
  { key: "calories", label: "Cal", step: "1" },
  { key: "protein", label: "Protein g", step: "0.1" },
  { key: "carbs", label: "Carbs g", step: "0.1" },
  { key: "fat", label: "Fat g", step: "0.1" },
] as const;

export default function AiMealBox({ date }: { date: string }) {
  const [state, estimate, estimating] = useActionState<EstimateState, FormData>(estimateMealAction, {});
  return (
    <section className="card ai-box">
      <h2>✨ Describe your meal</h2>
      <form action={estimate} className="stack">
        <label className="sr-only" htmlFor="ai-description">What did you eat?</label>
        <textarea
          id="ai-description"
          name="description"
          rows={2}
          maxLength={500}
          defaultValue={state.description}
          placeholder="e.g. 2 eggs, 2 slices of toast with butter, a glass of whole milk"
          required
        />
        {state.error && <p className="error">{state.error}</p>}
        <button type="submit" disabled={estimating}>{estimating ? "Estimating…" : "Estimate macros"}</button>
      </form>
      {/* key: a fresh review list for every new estimate */}
      {state.items && <Review key={JSON.stringify(state.items)} date={date} initial={state.items} note={state.note} />}
    </section>
  );
}

function Review({ date, initial, note }: { date: string; initial: EstimatedItem[]; note?: string }) {
  const [items, setItems] = useState(initial);
  const [result, setResult] = useState<{ error?: string; message?: string }>({});
  const [saving, startSaving] = useTransition();

  if (result.message) return <p className="success">{result.message} ✨</p>;

  const total = items.reduce((sum, i) => sum + i.calories * i.servings, 0);

  function edit(index: number, key: keyof EstimatedItem, value: string) {
    setItems((list) =>
      list.map((item, i) => (i === index ? { ...item, [key]: key === "name" ? value : Number(value) } : item)),
    );
  }

  return (
    <div className="stack ai-review">
      <p className="muted small">AI estimates. Check portions before adding.{note ? ` ${note}` : ""}</p>
      <ul className="ai-items">
        {items.map((item, index) => (
          <li key={index} className="ai-item">
            <div className="row">
              <input
                aria-label="Food name"
                value={item.name}
                maxLength={100}
                onChange={(e) => edit(index, "name", e.target.value)}
              />
              <button
                type="button"
                className="chip-x"
                aria-label={`Remove ${item.name}`}
                onClick={() => setItems((list) => list.filter((_, i) => i !== index))}
              >
                ×
              </button>
            </div>
            <div className="ai-fields">
              {FIELDS.map((f) => (
                <label key={f.key} className="small">
                  {f.label}
                  <input
                    type="number"
                    min="0"
                    step={f.step}
                    value={item[f.key]}
                    onChange={(e) => edit(index, f.key, e.target.value)}
                  />
                </label>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {items.length > 0 ? (
        <>
          <p className="small"><strong>Total: {Math.round(total).toLocaleString()} cal</strong> (macros are per serving)</p>
          {result.error && <p className="error">{result.error}</p>}
          <button
            type="button"
            disabled={saving}
            onClick={() => startSaving(async () => setResult(await addAiMeals(date, items)))}
          >
            {saving ? "Adding…" : `Add all (${items.length})`}
          </button>
        </>
      ) : (
        <p className="muted small">All items removed.</p>
      )}
    </div>
  );
}
