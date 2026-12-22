import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

import { ANSWER_SCHEMA, askJson, SUGGESTION_SCHEMA } from "./ai.server";
import { kbSearch } from "./rules";
import { findEmergency } from "./safety";

type Unavailable = { ok: false; why: "off" | "unavailable" | "emergency" };
export type AiSuggestionResult = { ok: true; text: string; reason: string; confidence: number } | Unavailable;
export type AiAnswerResult =
  | { ok: true; known: boolean; text: string; confidence: number; docId: string | null; docTitle: string | null }
  | Unavailable;

const suggestion = z.object({ summary: z.string().min(1), reason: z.string().min(1), confidence: z.number() });
const answer = z.object({ known: z.boolean(), answer: z.string(), document_id: z.string(), confidence: z.number() });

const clamp = (value: number) => Math.min(1, Math.max(0, value));

export const runIntakeAgent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ text: z.string().trim().min(1).max(1200), age: z.number().int().min(0).max(120) }).parse(d))
  .handler(async ({ data, context }): Promise<AiSuggestionResult> => {
    if (findEmergency(data.text)) return { ok: false, why: "emergency" };
    const agent = await context.supabase.from("ai_agents").select("prompt, enabled").eq("id", "intake").maybeSingle();
    if (agent.error || !agent.data) return { ok: false, why: "unavailable" };
    if (!agent.data.enabled) return { ok: false, why: "off" };
    try {
      const raw = await askJson(agent.data.prompt, `Patient age: ${data.age}\nPatient's own words: ${data.text}`, "intake_summary", SUGGESTION_SCHEMA);
      const out = suggestion.parse(raw);
      return { ok: true, text: out.summary, reason: out.reason, confidence: clamp(out.confidence) };
    } catch (error) {
      console.error("Intake Agent failed", error);
      return { ok: false, why: "unavailable" };
    }
  });

export const runFollowupAgent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        feeling: z.enum(["better", "same", "worse"]),
        newProblem: z.string().trim().max(800),
        taking: z.boolean(),
        visitReason: z.string().max(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<AiSuggestionResult> => {
    if (findEmergency(data.newProblem)) return { ok: false, why: "emergency" };
    const agent = await context.supabase.from("ai_agents").select("prompt, enabled").eq("id", "followup").maybeSingle();
    if (agent.error || !agent.data) return { ok: false, why: "unavailable" };
    if (!agent.data.enabled) return { ok: false, why: "off" };
    try {
      const input = `Visit 7 days ago was for: ${data.visitReason}\nFeeling now: ${data.feeling}\nNew problem in the patient's words: ${data.newProblem || "none"}\nTaking the medicine: ${data.taking ? "yes" : "no"}`;
      const raw = await askJson(agent.data.prompt, input, "followup_summary", SUGGESTION_SCHEMA);
      const out = suggestion.parse(raw);
      return { ok: true, text: out.summary, reason: out.reason, confidence: clamp(out.confidence) };
    } catch (error) {
      console.error("Follow-up Agent failed", error);
      return { ok: false, why: "unavailable" };
    }
  });

export const runKnowledgeAgent = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ question: z.string().trim().min(2).max(500) }).parse(d))
  .handler(async ({ data, context }): Promise<AiAnswerResult> => {
    if (findEmergency(data.question)) return { ok: false, why: "emergency" };
    const [agent, docs] = await Promise.all([
      context.supabase.from("ai_agents").select("prompt, enabled").eq("id", "knowledge").maybeSingle(),
      context.supabase.from("kb_docs").select("id, title, title_bn, body, tags").eq("enabled", true),
    ]);
    if (agent.error || !agent.data || docs.error) return { ok: false, why: "unavailable" };
    if (!agent.data.enabled) return { ok: false, why: "off" };
    const all = docs.data ?? [];
    if (all.length === 0) return { ok: true, known: false, text: "", confidence: 0.9, docId: null, docTitle: null };
    // The model sees every document title and tag, with the best keyword matches in full, so Bangla and Banglish questions still find their document.
    const ranked = kbSearch(data.question, all).slice(0, 3).map((r) => r.doc);
    const full = ranked.length > 0 ? ranked : all;
    try {
      const library = full.map((d) => `[${d.id}] ${d.title} / ${d.title_bn}\n${d.body}`).join("\n\n");
      const index = all.map((d) => `[${d.id}] ${d.title}`).join("\n");
      const raw = await askJson(agent.data.prompt, `Documents:\n${library}\n\nAll document titles:\n${index}\n\nQuestion: ${data.question}`, "kb_answer", ANSWER_SCHEMA);
      const out = answer.parse(raw);
      const doc = all.find((d) => d.id === out.document_id) ?? null;
      if (!out.known || !doc) return { ok: true, known: false, text: "", confidence: clamp(out.confidence), docId: null, docTitle: null };
      return { ok: true, known: true, text: out.answer, confidence: clamp(out.confidence), docId: doc.id, docTitle: doc.title };
    } catch (error) {
      console.error("Knowledge Agent failed", error);
      return { ok: false, why: "unavailable" };
    }
  });
