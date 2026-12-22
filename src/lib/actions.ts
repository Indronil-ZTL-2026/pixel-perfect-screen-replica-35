import { useQueryClient } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";

import { announceChange, forgetDemoSession, LIVE_SESSION_ID, patientOf, type Core } from "./demo";
import { clock, newId } from "./format";
import { ruleIntake, type AiSource, type FollowupAnswers, type Suggestion } from "./rules";

export const ACTORS = {
  patient: "Rahima Begum",
  assistant: "Shahin Alam",
  doctor: "Dr. Farhana Rahman",
  admin: "Tanvir Ahmed",
} as const;

export type Role = keyof typeof ACTORS;
export type Ctx = { core: Core; now: number };

function check(result: { error: { message: string } | null }): void {
  if (result.error) throw new Error(result.error.message);
}

export async function logAction(ctx: Ctx, role: Role, area: string, action: string, detail = ""): Promise<void> {
  check(
    await supabase.from("audit_log").insert({
      demo_id: ctx.core.uid,
      id: newId("au"),
      at_min: ctx.now,
      actor: ACTORS[role],
      role,
      area,
      action,
      detail,
    }),
  );
}

export type DecisionInput = {
  agent: string;
  subject: string;
  input: string;
  output: string;
  reason: string;
  confidence: number;
  source: AiSource;
  status: "pending" | "approved" | "edited" | "rejected" | "logged";
  decidedBy?: string;
  refType?: string;
  refId?: string;
};

export async function logDecision(ctx: Ctx, d: DecisionInput): Promise<void> {
  check(
    await supabase.from("ai_decisions").insert({
      demo_id: ctx.core.uid,
      id: newId("ai"),
      agent_id: d.agent,
      subject: d.subject,
      input: d.input,
      output: d.output,
      reason: d.reason,
      confidence: d.confidence,
      source: d.source,
      status: d.status,
      decided_by: d.decidedBy ?? null,
      ref_type: d.refType ?? null,
      ref_id: d.refId ?? null,
      at_min: ctx.now,
    }),
  );
  check(await supabase.from("ai_agents").update({ last_activity_min: ctx.now }).eq("id", d.agent));
}

async function routed(ctx: Ctx, subject: string, input: string, to: string): Promise<void> {
  await logDecision(ctx, {
    agent: "coordinator",
    subject,
    input,
    output: `Passed to ${to}`,
    reason: "Request type matched this specialist.",
    confidence: 0.97,
    source: "demo_logic",
    status: "logged",
    decidedBy: "Coordinator (automatic)",
  });
}

async function recalculated(ctx: Ctx, input: string, output: string, reason: string): Promise<void> {
  await logDecision(ctx, {
    agent: "queue",
    subject: "Estimates recalculated",
    input,
    output,
    reason,
    confidence: 0.9,
    source: "demo_logic",
    status: "logged",
    decidedBy: "Queue Agent (automatic)",
    refType: "session",
    refId: LIVE_SESSION_ID,
  });
}

type Sms = { toName: string; toMasked: string; body: string; reason: string };

async function sendSandboxSms(ctx: Ctx, sms: Sms): Promise<void> {
  check(
    await supabase.from("sms_outbox").insert({
      demo_id: ctx.core.uid,
      id: newId("sm"),
      to_name: sms.toName,
      to_masked: sms.toMasked,
      body: sms.body,
      reason: sms.reason,
      at_min: ctx.now,
    }),
  );
}

/** Runs a "when this happens, do this" rule if it is switched on. */
async function fire(ctx: Ctx, automationId: string, detail: string, sms?: Sms): Promise<void> {
  const rule = ctx.core.automations.find((a) => a.id === automationId);
  if (!rule || !rule.enabled) return;
  check(
    await supabase.from("automation_runs").insert({
      demo_id: ctx.core.uid,
      id: newId("ar"),
      automation_id: automationId,
      at_min: ctx.now,
      mode: "live",
      result: "ok",
      detail,
    }),
  );
  if (sms) await sendSandboxSms(ctx, sms);
}

function liveSession(ctx: Ctx): Tables<"chamber_sessions"> {
  const session = ctx.core.sessions.find((s) => s.id === LIVE_SESSION_ID);
  if (!session) throw new Error("Tonight's session was not found");
  return session;
}

function liveEntries(ctx: Ctx): Tables<"queue_entries">[] {
  return ctx.core.queue.filter((e) => e.session_id === LIVE_SESSION_ID);
}

function label(entry: Tables<"queue_entries">): string {
  return entry.lane === "report" ? `R${entry.serial}` : `Serial ${entry.serial}`;
}

async function updateEntry(id: string, patch: TablesUpdate<"queue_entries">): Promise<void> {
  check(await supabase.from("queue_entries").update(patch).eq("id", id));
}

async function updateSession(patch: TablesUpdate<"chamber_sessions">): Promise<void> {
  check(await supabase.from("chamber_sessions").update(patch).eq("id", LIVE_SESSION_ID));
}

/** The patient the doctor should see after the current one. */
export function nextUp(core: Core): Tables<"queue_entries"> | null {
  const session = core.sessions.find((s) => s.id === LIVE_SESSION_ID);
  const waiting = core.queue.filter((e) => e.session_id === LIVE_SESSION_ID && e.status === "waiting").sort((a, b) => a.serial - b.serial);
  const report = waiting.filter((e) => e.lane === "report");
  const regular = waiting.filter((e) => e.lane === "regular");
  if (session?.report_priority && report[0]) return report[0];
  return regular[0] ?? report[0] ?? null;
}

export async function callEntry(ctx: Ctx, entryId: string | null): Promise<void> {
  const session = liveSession(ctx);
  const serving = liveEntries(ctx).find((e) => e.status === "serving");
  const target = entryId ? liveEntries(ctx).find((e) => e.id === entryId) : null;
  if (!serving && !target) throw new Error("Nobody is waiting");
  if (serving) await updateEntry(serving.id, { status: "done", done_at_min: ctx.now });
  if (target) await updateEntry(target.id, { status: "serving", called_at_min: ctx.now });
  if (session.resume_at_min != null || session.doctor_status !== "in_chamber") {
    await updateSession({ resume_at_min: null, doctor_status: "in_chamber" });
  }
  const detail = [serving ? `${label(serving)} done` : null, target ? `${label(target)} called` : "queue finished"].filter(Boolean).join(", ");
  await logAction(ctx, "assistant", "queue", "Next patient", detail);
  await recalculated(ctx, detail, "Every waiting patient's time range updated", "One visit finished, so everyone moves up one place.");
}

export async function nextPatient(ctx: Ctx): Promise<void> {
  await callEntry(ctx, nextUp(ctx.core)?.id ?? null);
}

export async function doctorLate(ctx: Ctx, minutes: number): Promise<void> {
  const session = liveSession(ctx);
  const from = Math.max(ctx.now, session.resume_at_min ?? ctx.now);
  await updateSession({ resume_at_min: from + minutes, doctor_status: "late", late_total_min: session.late_total_min + minutes });
  const waiting = liveEntries(ctx).filter((e) => e.status === "waiting").length;
  await logAction(ctx, "assistant", "queue", "Marked doctor late", `${minutes} minutes; ${waiting} estimates moved`);
  await recalculated(ctx, `Doctor late by ${minutes} more minutes`, `All ${waiting} estimates moved ${minutes} minutes later`, "The doctor's delay is added to every waiting patient.");
  await fire(ctx, "a1", `${waiting} SMS queued in Sandbox: doctor ${minutes} minutes late`, {
    toName: `All waiting patients (${waiting})`,
    toMasked: "01******…",
    body: `Niramoy: The doctor is running ${minutes} minutes late. Open the app for your new time.`,
    reason: "Doctor is late",
  });
}

export async function doctorBack(ctx: Ctx): Promise<void> {
  await updateSession({ resume_at_min: null, doctor_status: "in_chamber" });
  await logAction(ctx, "assistant", "queue", "Doctor is in the chamber", "Delay cleared");
  await recalculated(ctx, "Doctor is back in the chamber", "Remaining delay removed from every estimate", "The doctor is seeing patients again.");
}

export async function skipEntry(ctx: Ctx, entry: Tables<"queue_entries">): Promise<void> {
  await updateEntry(entry.id, { status: "skipped" });
  await logAction(ctx, "assistant", "queue", "Skipped patient", `${label(entry)} was not present; can be called back`);
  await recalculated(ctx, `${label(entry)} skipped`, "Patients behind moved one place earlier", "A skipped patient waits outside the order until called back.");
}

export async function recallEntry(ctx: Ctx, entry: Tables<"queue_entries">): Promise<void> {
  await updateEntry(entry.id, { status: "waiting" });
  await logAction(ctx, "assistant", "queue", "Called back skipped patient", `${label(entry)} is back in the queue`);
  await recalculated(ctx, `${label(entry)} called back`, "Patients behind moved one place later", "The patient returned and keeps the original serial.");
}

export async function markNoShow(ctx: Ctx, entry: Tables<"queue_entries">): Promise<void> {
  await updateEntry(entry.id, { status: "no_show", done_at_min: ctx.now });
  await logAction(ctx, "assistant", "queue", "Marked no-show", `${label(entry)} did not come`);
  await recalculated(ctx, `${label(entry)} marked no-show`, "Patients behind moved one place earlier", "One fewer visit ahead, and the no-show rate for tonight changed.");
}

export async function cancelEntry(ctx: Ctx, entry: Tables<"queue_entries">, role: Role): Promise<void> {
  await updateEntry(entry.id, { status: "cancelled", done_at_min: ctx.now });
  await logAction(ctx, role, "queue", "Cancelled serial", `${label(entry)} freed for the waitlist`);
  await recalculated(ctx, `${label(entry)} cancelled`, "Patients behind moved one place earlier; freed serial shown to the assistant", "A cancelled serial removes one visit.");
  const first = ctx.core.waitlist.find((w) => w.status === "waiting" && w.doctor_id === "d1");
  const person = first ? patientOf(ctx.core, first.patient_id) : undefined;
  await fire(
    ctx,
    "a2",
    person ? `Freed ${label(entry).toLowerCase()} shown; SMS queued in Sandbox to ${person.name}` : `Freed ${label(entry).toLowerCase()} shown; waitlist is empty`,
    person
      ? { toName: person.name, toMasked: person.phone_masked, body: "Niramoy: A serial may open tonight. Keep your phone near; the chamber will offer it to you.", reason: "Serial cancelled" }
      : undefined,
  );
}

/** Serials in tonight's regular queue that were cancelled and are not taken or on offer. */
export function freedSerials(core: Core): number[] {
  const entries = core.queue.filter((e) => e.session_id === LIVE_SESSION_ID && e.lane === "regular");
  const active = new Set(entries.filter((e) => e.status !== "cancelled").map((e) => e.serial));
  const offered = new Set(core.waitlist.filter((w) => w.status === "offered").map((w) => w.offered_serial));
  const freed = new Set(entries.filter((e) => e.status === "cancelled").map((e) => e.serial));
  return [...freed].filter((s) => !active.has(s) && !offered.has(s)).sort((a, b) => a - b);
}

export async function offerSerial(ctx: Ctx, w: Tables<"waitlist_entries">, serial: number): Promise<void> {
  check(await supabase.from("waitlist_entries").update({ status: "offered", offered_serial: serial, offered_min: ctx.now }).eq("id", w.id));
  const person = patientOf(ctx.core, w.patient_id);
  await logAction(ctx, "assistant", "waitlist", "Offered freed serial", `Serial ${serial} offered to ${person?.name ?? "waitlist patient"}`);
  if (person) {
    await sendSandboxSms(ctx, {
      toName: person.name,
      toMasked: person.phone_masked,
      body: `Niramoy: Serial ${serial} is free tonight with Dr. Farhana Rahman. Open the app to accept it.`,
      reason: "Waitlist offer",
    });
  }
}

export async function acceptOffer(ctx: Ctx, w: Tables<"waitlist_entries">, role: Role): Promise<void> {
  if (w.offered_serial == null) throw new Error("This offer is no longer open");
  const id = newId("q");
  const summary = w.complaint.trim() ? ruleIntake(w.complaint) : null;
  check(
    await supabase.from("queue_entries").insert({
      demo_id: ctx.core.uid,
      id,
      session_id: LIVE_SESSION_ID,
      patient_id: w.patient_id,
      booked_by: w.booked_by,
      serial: w.offered_serial,
      lane: "regular",
      status: "waiting",
      source: "waitlist",
      complaint: w.complaint,
      ai_summary: summary?.text ?? null,
      ai_reason: summary?.reason ?? null,
      ai_source: summary?.source ?? null,
      summary_status: summary ? "pending" : "none",
      created_min: ctx.now,
    }),
  );
  check(await supabase.from("waitlist_entries").update({ status: "accepted" }).eq("id", w.id));
  const person = patientOf(ctx.core, w.patient_id);
  await logAction(ctx, role, "waitlist", "Accepted offered serial", `${person?.name ?? "Patient"} took serial ${w.offered_serial}`);
  if (summary) {
    await logDecision(ctx, {
      agent: "intake",
      subject: `Summary for serial ${w.offered_serial}`,
      input: w.complaint,
      output: summary.text,
      reason: summary.reason,
      confidence: summary.confidence,
      source: summary.source,
      status: "pending",
      refType: "queue_entry",
      refId: id,
    });
  }
  await recalculated(ctx, `Serial ${w.offered_serial} taken from the waitlist`, "Patients behind moved one place later", "The freed serial is in use again.");
}

export async function declineOffer(ctx: Ctx, w: Tables<"waitlist_entries">, role: Role): Promise<void> {
  check(await supabase.from("waitlist_entries").update({ status: "declined" }).eq("id", w.id));
  const person = patientOf(ctx.core, w.patient_id);
  await logAction(ctx, role, "waitlist", "Declined offered serial", `${person?.name ?? "Patient"} declined serial ${w.offered_serial ?? ""}; it is free again`);
}

export async function joinWaitlist(ctx: Ctx, input: { doctorId: string; patientId: string; complaint: string }): Promise<void> {
  check(
    await supabase.from("waitlist_entries").insert({
      demo_id: ctx.core.uid,
      id: newId("w"),
      doctor_id: input.doctorId,
      patient_id: input.patientId,
      booked_by: ctx.core.state.me_patient_id,
      complaint: input.complaint,
      status: "waiting",
      created_min: ctx.now,
    }),
  );
  const person = patientOf(ctx.core, input.patientId);
  const doctor = ctx.core.doctors.find((d) => d.id === input.doctorId);
  await logAction(ctx, "patient", "waitlist", "Joined waitlist", `For ${person?.name ?? "patient"} with ${doctor?.name ?? "doctor"}`);
}

export async function bookSerial(ctx: Ctx, input: { sessionId: string; patientId: string; complaint: string; suggestion: Suggestion }): Promise<number> {
  const session = ctx.core.sessions.find((s) => s.id === input.sessionId);
  if (!session) throw new Error("This doctor has no session to book");
  const taken = ctx.core.queue.filter((e) => e.session_id === session.id && e.lane === "regular");
  const serial = Math.max(session.booked_base, ...taken.map((e) => e.serial)) + 1;
  const id = newId("q");
  check(
    await supabase.from("queue_entries").insert({
      demo_id: ctx.core.uid,
      id,
      session_id: session.id,
      patient_id: input.patientId,
      booked_by: ctx.core.state.me_patient_id,
      serial,
      lane: "regular",
      status: "waiting",
      source: "booked",
      complaint: input.complaint,
      ai_summary: input.suggestion.text,
      ai_reason: input.suggestion.reason,
      ai_source: input.suggestion.source,
      summary_status: "pending",
      created_min: ctx.now,
    }),
  );
  const person = patientOf(ctx.core, input.patientId);
  const doctor = ctx.core.doctors.find((d) => d.id === session.doctor_id);
  await routed(ctx, "Booking text routed", `New booking with free text (serial ${serial})`, "Intake Agent");
  await logDecision(ctx, {
    agent: "intake",
    subject: `Summary for serial ${serial} (${doctor?.name ?? "doctor"})`,
    input: input.complaint,
    output: input.suggestion.text,
    reason: input.suggestion.reason,
    confidence: input.suggestion.confidence,
    source: input.suggestion.source,
    status: "pending",
    refType: "queue_entry",
    refId: id,
  });
  await logAction(ctx, "patient", "queue", "Booked serial", `${person?.name ?? "Patient"}: serial ${serial} with ${doctor?.name ?? "doctor"}`);
  return serial;
}

export async function joinReportLane(ctx: Ctx, input: { patientId: string; note: string }): Promise<number> {
  const session = liveSession(ctx);
  const lane = liveEntries(ctx).filter((e) => e.lane === "report");
  const serial = Math.max(0, ...lane.map((e) => e.serial)) + 1;
  check(
    await supabase.from("queue_entries").insert({
      demo_id: ctx.core.uid,
      id: newId("r"),
      session_id: LIVE_SESSION_ID,
      patient_id: input.patientId,
      booked_by: ctx.core.state.me_patient_id,
      serial,
      lane: "report",
      status: "waiting",
      source: "report_lane",
      report_note: input.note,
      created_min: ctx.now,
    }),
  );
  const person = patientOf(ctx.core, input.patientId);
  await routed(ctx, "Report ready routed", `Report lane entry R${serial} created`, "Report Agent");
  await logAction(ctx, "patient", "report", "Joined report lane", `R${serial}: ${input.note}`);
  await fire(ctx, "a3", `SMS queued in Sandbox to ${person?.name ?? "patient"} (R${serial})`, person
    ? { toName: person.name, toMasked: person.phone_masked, body: `Niramoy: You are R${serial} in the report lane tonight. The doctor leaves at ${clock(session.ends_min)}. Bring the printed report.`, reason: "Report ready" }
    : undefined);
  return serial;
}

export async function decideReportWarning(ctx: Ctx, input: { status: "approved" | "edited" | "rejected"; warning: string; text: string; reason: string }): Promise<void> {
  if (input.status === "rejected") await updateSession({ report_warning_closed: true });
  else await updateSession({ report_priority: true, report_warning_closed: true });
  await logDecision(ctx, {
    agent: "report",
    subject: "Report lane warning",
    input: input.warning,
    output: input.text,
    reason: input.reason,
    confidence: 0.85,
    source: "demo_logic",
    status: input.status,
    decidedBy: `${ACTORS.assistant} (assistant)`,
    refType: "session",
    refId: LIVE_SESSION_ID,
  });
  await logAction(ctx, "assistant", "ai", `${input.status === "rejected" ? "Rejected" : input.status === "edited" ? "Edited" : "Approved"} AI suggestion`, "Report lane warning");
  if (input.status !== "rejected") await recalculated(ctx, "Report patients moved to the front", "Regular patients wait about 3 minutes more for each report patient", "The assistant approved seeing report patients first.");
}

export async function setReportPriority(ctx: Ctx, on: boolean): Promise<void> {
  await updateSession({ report_priority: on });
  await logAction(ctx, "assistant", "report", on ? "Report patients first" : "Report patients after regular queue", "Changed by hand");
  await recalculated(ctx, on ? "Report patients moved to the front" : "Report patients moved after the regular queue", "Every time range updated", "The order of the two lanes changed.");
}

export type SummaryKind = "queue_entry" | "followup";

export async function decideSummary(
  ctx: Ctx,
  input: { kind: SummaryKind; id: string; status: "approved" | "edited" | "rejected"; text: string; subject: string; original: string; reason: string; source: AiSource; role: Role },
): Promise<void> {
  const patch = { summary_status: input.status, ...(input.status === "edited" ? { ai_summary: input.text } : {}) };
  if (input.kind === "queue_entry") check(await supabase.from("queue_entries").update(patch).eq("id", input.id));
  else check(await supabase.from("followups").update(patch).eq("id", input.id));
  const decidedBy = `${ACTORS[input.role]} (${input.role})`;
  const pending = await supabase.from("ai_decisions").select("id").eq("ref_type", input.kind).eq("ref_id", input.id).eq("status", "pending").limit(1);
  check(pending);
  const existing = pending.data?.[0];
  if (existing) {
    check(await supabase.from("ai_decisions").update({ status: input.status, decided_by: decidedBy, output: input.text }).eq("id", existing.id));
  } else {
    await logDecision(ctx, {
      agent: input.kind === "queue_entry" ? "intake" : "followup",
      subject: input.subject,
      input: input.original,
      output: input.text,
      reason: input.reason,
      confidence: 0.7,
      source: input.source,
      status: input.status,
      decidedBy,
      refType: input.kind,
      refId: input.id,
    });
  }
  const verb = input.status === "approved" ? "Approved" : input.status === "edited" ? "Edited" : "Rejected";
  await logAction(ctx, input.role, "ai", `${verb} AI suggestion`, input.subject);
}

export async function answerFollowup(ctx: Ctx, f: Tables<"followups">, a: FollowupAnswers, suggestion: Suggestion): Promise<void> {
  check(
    await supabase
      .from("followups")
      .update({
        status: "answered",
        feeling: a.feeling,
        new_problem: a.newProblem,
        taking_medicine: a.taking,
        ai_summary: suggestion.text,
        ai_reason: suggestion.reason,
        ai_source: suggestion.source,
        summary_status: "pending",
        answered_min: ctx.now,
      })
      .eq("id", f.id),
  );
  const person = patientOf(ctx.core, f.patient_id);
  const name = person?.name ?? "Patient";
  await routed(ctx, "Follow-up answer routed", `7-day answer received from ${name}`, "Follow-up Agent");
  await logDecision(ctx, {
    agent: "followup",
    subject: `Follow-up summary: ${name}`,
    input: `${a.feeling}; ${a.newProblem.trim() ? `"${a.newProblem.trim()}"` : "no new problem"}; ${a.taking ? "taking medicine" : "not taking medicine"}`,
    output: suggestion.text,
    reason: suggestion.reason,
    confidence: suggestion.confidence,
    source: suggestion.source,
    status: "pending",
    refType: "followup",
    refId: f.id,
  });
  await logAction(ctx, "patient", "followup", "Answered 7-day follow-up", `Feeling ${a.feeling}${a.feeling === "worse" ? "; moved to top of doctor list" : ""}`);
  if (a.feeling === "worse") {
    await fire(ctx, "a5", `${name} moved to top of follow-up list`, {
      toName: ACTORS.doctor,
      toMasked: "017*****905",
      body: "Niramoy: A patient reports feeling worse after 7 days. Open the follow-up list.",
      reason: 'Follow-up says "worse"',
    });
  }
}

export const REPLY_TEXT: Record<string, { en: string; bn: string }> = {
  continue: { en: "Continue the medicine", bn: "ওষুধ চালিয়ে যান" },
  call_me: { en: "Call me", bn: "আমাকে ফোন করুন" },
  come_back: { en: "Come back to the chamber", bn: "আবার চেম্বারে আসুন" },
};

export async function replyFollowup(ctx: Ctx, f: Tables<"followups">, reply: "continue" | "call_me" | "come_back"): Promise<void> {
  check(await supabase.from("followups").update({ doctor_reply: reply, replied_min: ctx.now }).eq("id", f.id));
  const person = patientOf(ctx.core, f.patient_id);
  const text = REPLY_TEXT[reply]?.en ?? reply;
  await logAction(ctx, "doctor", "followup", "Replied to follow-up", `"${text}" sent to ${person?.name ?? "patient"}`);
  if (person) {
    await sendSandboxSms(ctx, { toName: person.name, toMasked: person.phone_masked, body: `Niramoy: Dr. Farhana Rahman says: ${text}.`, reason: "Follow-up reply" });
  }
}

// ---- Privacy and memory ----

export async function setConsent(ctx: Ctx, on: boolean): Promise<void> {
  check(await supabase.from("demo_state").update({ memory_consent: on }).eq("demo_id", ctx.core.uid));
  if (!on) check(await supabase.from("memory_items").delete().eq("patient_id", ctx.core.state.me_patient_id));
  await logAction(ctx, "patient", "privacy", on ? "Gave consent for AI memory" : "Withdrew consent for AI memory", on ? "" : "All remembered items deleted");
}

export async function deleteMemory(ctx: Ctx): Promise<void> {
  check(await supabase.from("memory_items").delete().eq("patient_id", ctx.core.state.me_patient_id));
  await logAction(ctx, "patient", "privacy", "Deleted AI memory", "All remembered items removed");
}

export async function remember(ctx: Ctx, kind: "preference" | "past_record", content: string): Promise<void> {
  if (!ctx.core.state.memory_consent) return;
  check(await supabase.from("memory_items").insert({ demo_id: ctx.core.uid, id: newId("m"), patient_id: ctx.core.state.me_patient_id, kind, content, at_min: ctx.now }));
}

export async function setTravelMin(ctx: Ctx, minutes: number): Promise<void> {
  check(await supabase.from("demo_state").update({ travel_min: minutes }).eq("demo_id", ctx.core.uid));
  await remember(ctx, "preference", `Travel time from home to the chamber: about ${minutes} minutes`);
  await logAction(ctx, "patient", "queue", "Changed travel time", `${minutes} minutes from home`);
}

// ---- Admin ----

export async function toggleAgent(ctx: Ctx, agent: Tables<"ai_agents">, on: boolean): Promise<void> {
  check(await supabase.from("ai_agents").update({ enabled: on }).eq("id", agent.id));
  await logAction(ctx, "admin", "admin", on ? "Switched AI agent on" : "Switched AI agent off", agent.name);
}

export async function savePrompt(ctx: Ctx, agent: Tables<"ai_agents">, prompt: string): Promise<void> {
  check(await supabase.from("ai_agents").update({ prompt }).eq("id", agent.id));
  await logAction(ctx, "admin", "admin", "Edited agent prompt", agent.name);
}

export async function saveKbDoc(ctx: Ctx, doc: { id: string | null; title: string; title_bn: string; body: string; tags: string }): Promise<void> {
  if (doc.id) {
    check(await supabase.from("kb_docs").update({ title: doc.title, title_bn: doc.title_bn, body: doc.body, tags: doc.tags, updated_min: ctx.now }).eq("id", doc.id));
  } else {
    check(await supabase.from("kb_docs").insert({ demo_id: ctx.core.uid, id: newId("k"), title: doc.title, title_bn: doc.title_bn, body: doc.body, tags: doc.tags, updated_min: ctx.now }));
  }
  await logAction(ctx, "admin", "admin", doc.id ? "Edited knowledge base document" : "Added knowledge base document", `"${doc.title}"`);
}

export async function toggleKbDoc(ctx: Ctx, doc: Tables<"kb_docs">, on: boolean): Promise<void> {
  check(await supabase.from("kb_docs").update({ enabled: on }).eq("id", doc.id));
  await logAction(ctx, "admin", "admin", on ? "Published knowledge base document" : "Unpublished knowledge base document", `"${doc.title}"`);
}

export async function deleteKbDoc(ctx: Ctx, doc: Tables<"kb_docs">): Promise<void> {
  check(await supabase.from("kb_docs").delete().eq("id", doc.id));
  await logAction(ctx, "admin", "admin", "Deleted knowledge base document", `"${doc.title}"`);
}

export async function toggleAutomation(ctx: Ctx, rule: Tables<"automations">, on: boolean): Promise<void> {
  check(await supabase.from("automations").update({ enabled: on }).eq("id", rule.id));
  await logAction(ctx, "admin", "admin", on ? "Switched automation on" : "Switched automation off", rule.name);
}

export async function testAutomation(ctx: Ctx, rule: Tables<"automations">): Promise<void> {
  check(
    await supabase.from("automation_runs").insert({
      demo_id: ctx.core.uid,
      id: newId("ar"),
      automation_id: rule.id,
      at_min: ctx.now,
      mode: "test",
      result: "ok",
      detail: `Test run: 1 SMS queued in Sandbox to ${ACTORS.admin}`,
    }),
  );
  await sendSandboxSms(ctx, { toName: `${ACTORS.admin} (test)`, toMasked: "016*****772", body: rule.sample_message, reason: `Test: ${rule.name}` });
  await logAction(ctx, "admin", "admin", "Tested automation", rule.name);
}

export async function saveSettings(ctx: Ctx, patch: TablesUpdate<"demo_state">): Promise<void> {
  check(await supabase.from("demo_state").update(patch).eq("demo_id", ctx.core.uid));
  await logAction(ctx, "admin", "admin", "Changed system settings", Object.keys(patch).join(", "));
}

export async function decideChamber(ctx: Ctx, chamber: Tables<"chambers">, status: "approved" | "rejected"): Promise<void> {
  check(await supabase.from("chambers").update({ status }).eq("id", chamber.id));
  const doctorNames = ctx.core.doctors.filter((d) => d.chamber_id === chamber.id).map((d) => d.name);
  if (doctorNames.length > 0) {
    check(await supabase.from("app_users").update({ status: status === "approved" ? "active" : "suspended" }).in("name", doctorNames));
  }
  await logAction(ctx, "admin", "approvals", status === "approved" ? "Approved chamber" : "Rejected chamber", chamber.name);
}

export async function setUserStatus(ctx: Ctx, user: Tables<"app_users">, status: "active" | "suspended"): Promise<void> {
  check(await supabase.from("app_users").update({ status }).eq("id", user.id));
  await logAction(ctx, "admin", "admin", status === "active" ? "Reactivated user" : "Suspended user", `${user.name} (${user.role})`);
}

export async function setUserRole(ctx: Ctx, user: Tables<"app_users">, role: string): Promise<void> {
  check(await supabase.from("app_users").update({ role }).eq("id", user.id));
  await logAction(ctx, "admin", "admin", "Changed user role", `${user.name}: ${user.role} to ${role}`);
}

export async function logSimple(ctx: Ctx, role: Role, area: string, action: string, detail = ""): Promise<void> {
  await logAction(ctx, role, area, action, detail);
}

export async function logKnowledge(ctx: Ctx, input: { question: string; answer: string; reason: string; confidence: number; source: AiSource; docId: string | null }): Promise<void> {
  await logDecision(ctx, {
    agent: "knowledge",
    subject: `Answer: "${input.question.slice(0, 60)}"`,
    input: input.question,
    output: input.answer,
    reason: input.reason,
    confidence: input.confidence,
    source: input.source,
    status: "logged",
    decidedBy: "Knowledge Agent (automatic)",
    ...(input.docId ? { refType: "kb_doc", refId: input.docId } : {}),
  });
}

export async function resetDemo(): Promise<void> {
  check(await supabase.rpc("reset_demo"));
}

/** Deletes this visitor's whole copy and ends the anonymous session. */
export async function deleteMyData(): Promise<void> {
  check(await supabase.rpc("delete_my_demo"));
  await supabase.auth.signOut();
  forgetDemoSession();
}

export async function exportMyData(core: Core): Promise<Record<string, unknown>> {
  const me = core.state.me_patient_id;
  const family = core.patients.filter((p) => p.id === me || p.guardian_id === me);
  const ids = family.map((p) => p.id);
  const memory = await supabase.from("memory_items").select("*").eq("patient_id", me);
  check(memory);
  const strip = <T extends { demo_id: string }>(list: T[]) => list.map(({ demo_id: _demo, ...rest }) => rest);
  return {
    exported_from: "Niramoy demo",
    people: strip(family),
    queue_entries: strip(core.queue.filter((e) => ids.includes(e.patient_id))),
    waitlist_entries: strip(core.waitlist.filter((w) => ids.includes(w.patient_id))),
    followups: strip(core.followups.filter((f) => ids.includes(f.patient_id))),
    ai_memory: strip(memory.data ?? []),
    consent_for_ai_memory: core.state.memory_consent,
  };
}

/** Runs a change, refreshes every screen and reports failures to the person. */
export function useAct() {
  const client = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const run = useCallback(
    async (key: string, fn: () => Promise<unknown>, done?: string): Promise<boolean> => {
      setBusy(key);
      try {
        await fn();
        await client.invalidateQueries();
        announceChange();
        if (done) toast.success(done);
        return true;
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Something went wrong. Please try again.");
        return false;
      } finally {
        setBusy(null);
      }
    },
    [client],
  );
  return { run, busy };
}
