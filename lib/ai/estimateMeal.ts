// Asks Claude to estimate macros for a meal description (server only).
// The API key is read from ANTHROPIC_API_KEY and never reaches the browser.
import Anthropic from "@anthropic-ai/sdk";

export type EstimatedItem = {
  name: string;
  servings: number;
  calories: number; // per serving
  protein: number;
  carbs: number;
  fat: number;
};

export type Estimate = { items: EstimatedItem[]; note: string };

const MODEL = "claude-opus-5-5";

const SYSTEM = `You estimate nutrition for a weight-gain tracking app.
The user describes what they ate in plain words. Split it into separate food items.
For each item give a short name (max 40 characters), the number of servings eaten, and
the calories, protein, carbs and fat in grams for ONE serving, so servings x macros = total.
Use typical US portion sizes when the user doesn't say an amount, and use the amounts they give.
Round calories to whole numbers and grams to one decimal.
If the text is not about food, return no items and explain in the note.
Use the note for one short sentence about any assumption you made (e.g. "Assumed large eggs").`;

// Structured output: Claude must reply with exactly this JSON shape.
const SCHEMA = {
  type: "object",
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        properties: {
          name: { type: "string" },
          servings: { type: "number" },
          calories: { type: "number" },
          protein: { type: "number" },
          carbs: { type: "number" },
          fat: { type: "number" },
        },
        required: ["name", "servings", "calories", "protein", "carbs", "fat"],
        additionalProperties: false,
      },
    },
    note: { type: "string" },
  },
  required: ["items", "note"],
  additionalProperties: false,
};

export function aiConfigured() {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export async function estimateMeal(description: string): Promise<Estimate> {
  const client = new Anthropic(); // reads ANTHROPIC_API_KEY

  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 16000,
    // Low effort: this is a quick lookup, not a hard reasoning task.
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    // If the model declines for a safety reason, let the API retry on a suitable model.
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    system: SYSTEM,
    messages: [{ role: "user", content: description }],
  });

  if (response.stop_reason === "refusal") {
    return { items: [], note: "Claude couldn't estimate that one. Try describing it differently." };
  }
  if (response.stop_reason === "max_tokens") {
    return { items: [], note: "That description was too long to estimate. Try a shorter one." };
  }

  const text = response.content.find((b) => b.type === "text");
  if (!text || text.type !== "text") throw new Error("No answer from Claude.");
  return JSON.parse(text.text) as Estimate;
}
