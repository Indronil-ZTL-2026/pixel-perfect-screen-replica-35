import { streamResponse } from "@lovable.dev/ai-gateway";

/** Fixed rules appended to every agent prompt; an admin cannot edit them away. */
export const SAFETY_RULES =
  "Hard rules: never diagnose, never name a likely disease, never prescribe, never suggest or change a medicine or dose, never interpret a test result. Use only what the person wrote. Invented patients only. A doctor or assistant reviews your output.";

/** Asks the live AI service for a JSON object that follows the given schema. */
export async function askJson(instructions: string, input: string, name: string, schema: Record<string, unknown>): Promise<unknown> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: `${instructions}\n\n${SAFETY_RULES}`,
    input,
    reasoning: { effort: "low" },
    text: { format: { type: "json_schema", name, schema, strict: true } },
  });
  let text = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
  }
  return JSON.parse(text);
}

export const SUGGESTION_SCHEMA = {
  type: "object",
  properties: {
    summary: { type: "string", description: "The short text for the doctor." },
    reason: { type: "string", description: "One sentence saying why the summary reads this way." },
    confidence: { type: "number", description: "Between 0 and 1." },
  },
  required: ["summary", "reason", "confidence"],
  additionalProperties: false,
} as const;

export const ANSWER_SCHEMA = {
  type: "object",
  properties: {
    known: { type: "boolean", description: "False when the documents do not contain the answer." },
    answer: { type: "string", description: "The answer in the language of the question, at most three short sentences." },
    document_id: { type: "string", description: "The id of the one document the answer came from, or an empty string." },
    confidence: { type: "number", description: "Between 0 and 1." },
  },
  required: ["known", "answer", "document_id", "confidence"],
  additionalProperties: false,
} as const;
