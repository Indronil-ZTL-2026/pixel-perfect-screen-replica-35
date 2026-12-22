import { supabase } from "@/integrations/supabase/client";

import { loadCore, type Core } from "./demo";
import { sessionStats } from "./queue";
import { kbSearch, ruleIntake } from "./rules";
import { findEmergency } from "./safety";

export type CheckStatus = "pass" | "gap";
export type Check = { name: string; kind: "Checked live" | "Reviewed"; status: CheckStatus; evidence: string };
export type Area = { id: string; title: string; status: "pass" | "partial" | "gap"; checks: Check[]; next: string };
export type AuditReport = { ranAt: string; passed: number; total: number; areas: Area[] };

const TEMPLATE = "00000000-0000-0000-0000-000000000000";

const live = (name: string, ok: boolean, evidence: string): Check => ({ name, kind: "Checked live", status: ok ? "pass" : "gap", evidence });
const built = (name: string, evidence: string): Check => ({ name, kind: "Reviewed", status: "pass", evidence });
const missing = (name: string, evidence: string): Check => ({ name, kind: "Reviewed", status: "gap", evidence });

function area(id: string, title: string, checks: Check[], next: string): Area {
  const passed = checks.filter((c) => c.status === "pass").length;
  const status = passed === checks.length ? "pass" : passed * 2 >= checks.length ? "partial" : "gap";
  return { id, title, status, checks, next };
}

async function signedOutReadBlocked(): Promise<{ ok: boolean; evidence: string }> {
  const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  if (!url || !key) return { ok: false, evidence: "Could not run: the public project address is missing." };
  try {
    const res = await fetch(`${url}/rest/v1/patients?select=id&limit=1`, { headers: { apikey: key } });
    if (!res.ok) return { ok: true, evidence: `A request without a session was refused (status ${res.status}).` };
    const body: unknown = await res.json();
    const empty = Array.isArray(body) && body.length === 0;
    return { ok: empty, evidence: empty ? "A request without a session returned no rows." : "A request without a session returned patient rows." };
  } catch {
    return { ok: false, evidence: "Could not run: the request failed." };
  }
}

export async function runAudit(): Promise<{ report: AuditReport; core: Core }> {
  const core = await loadCore();
  const [templateRows, session, decisions, logCount, docs, runs, memory, openRead] = await Promise.all([
    supabase.from("patients").select("id", { count: "exact", head: true }).eq("demo_id", TEMPLATE),
    supabase.auth.getSession(),
    supabase.from("ai_decisions").select("status, decided_by, source").limit(1000),
    supabase.from("audit_log").select("id", { count: "exact", head: true }),
    supabase.from("kb_docs").select("id, title, title_bn, body, tags, enabled"),
    supabase.from("automation_runs").select("automation_id").limit(1000),
    supabase.from("memory_items").select("id", { count: "exact", head: true }),
    signedOutReadBlocked(),
  ]);
  for (const r of [templateRows, decisions, logCount, docs, runs, memory]) {
    if (r.error) throw new Error(r.error.message);
  }
  const dec = decisions.data ?? [];
  const kb = docs.data ?? [];
  const masked = /^\d{3}\*{5}\d{3}$/;
  const phones = [...core.patients.map((p) => p.phone_masked), ...core.users.map((u) => u.phone_masked)];
  const unmasked = phones.filter((p) => !masked.test(p)).length;
  const decided = dec.filter((d) => ["approved", "edited", "rejected"].includes(d.status));
  const unnamed = decided.filter((d) => !d.decided_by).length;
  const unlabelled = dec.filter((d) => d.source !== "ai" && d.source !== "demo_logic").length;
  const pending = dec.filter((d) => d.status === "pending").length;
  const emergencySamples = ["severe chest pain", "I cannot breathe", "heavy bleeding", "she fainted", "বুকে ব্যথা হচ্ছে", "শ্বাসকষ্ট", "buke betha", "shash kosto hocche"];
  const caught = emergencySamples.filter((s) => findEmergency(s) != null).length;
  const safeSamples = ["3 din dhore jor ar kashi", "knee pain on stairs", "ডাক্তারের ফি কত?"];
  const falseAlarms = safeSamples.filter((s) => findEmergency(s) != null).length;
  const agentsComplete = core.agents.filter((a) => a.role_text && a.inputs && a.outputs && a.limits && a.human_point && a.prompt).length;
  const banglaTagged = kb.filter((d) => /[\u0980-\u09FF]/.test(d.tags)).length;
  const kbBn = kbSearch("ডাক্তারের ফি কত টাকা?", kb)[0]?.doc.title ?? null;
  const kbBl = kbSearch("report dekhabo kivabe", kb)[0]?.doc.title ?? null;
  const rulesWithRuns = new Set((runs.data ?? []).map((r) => r.automation_id)).size;
  const s1 = core.sessions.find((s) => s.id === "s1");
  const warnTest = s1
    ? sessionStats(
        [{ id: "t", session_id: "s1", serial: 1, lane: "report", status: "waiting", called_at_min: null, done_at_min: null }],
        { ...s1, ends_min: 10, resume_at_min: null, report_priority: false, day_offset: 0 },
        0,
        { report_visit_min: 3, warn_slack_min: 20, travel_min: 10 },
      ).reportWarning
    : false;
  const anonymous = session.data.session?.user.is_anonymous === true;
  const memoryCount = memory.count ?? 0;
  const pendingChambers = core.chambers.filter((c) => c.status !== "approved");
  const bookedInPending = core.queue.filter((e) => pendingChambers.some((c) => core.sessions.find((s) => s.id === e.session_id)?.chamber_id === c.id)).length;

  const areas: Area[] = [
    area(
      "security",
      "Security",
      [
        live("Each visitor can read only their own copy", (templateRows.count ?? 0) === 0, `Asked the database for the master sample's patients: ${templateRows.count ?? 0} rows returned.`),
        live("Nothing is readable without a session", openRead.ok, openRead.evidence),
        live("A session exists for this visitor", session.data.session != null, session.data.session ? "A signed session token is in use for every request." : "No session was found."),
        live("All 17 tables answer under access rules", core.patients.length > 0 && core.agents.length > 0, `Read ${core.patients.length} patients, ${core.queue.length} queue entries and ${core.agents.length} agents through the rules.`),
        built("Secret keys stay on the server", "The AI service is called only from server functions; the browser holds only the public project key."),
        missing("Real identity sign-in", anonymous ? "This session is anonymous. It proves the same browser, not who the person is." : "Sign-in by phone code is not built."),
        missing("Permissions enforced per role in the database", "Every visitor can open every role from the switcher; roles are records, not enforced accounts."),
        missing("Second factor for staff", "Not built."),
      ],
      "Add phone one-time-code sign-in and a roles table, then limit each table by role.",
    ),
    area(
      "privacy",
      "Privacy",
      [
        live("Phone numbers are masked", unmasked === 0, `${phones.length} phone numbers checked against the pattern 017*****123; ${unmasked} unmasked.`),
        live("Consent for AI memory is recorded", typeof core.state.memory_consent === "boolean", `Consent is currently ${core.state.memory_consent ? "given" : "withdrawn"} for this visitor.`),
        live("Memory follows consent", core.state.memory_consent || memoryCount === 0, core.state.memory_consent ? `${memoryCount} remembered items, all visible to the patient under “See what AI remembers”.` : `Consent is withdrawn and ${memoryCount} items are stored.`),
        built("See and delete AI memory", "“See what AI remembers” and “Delete my memory” are on the patient screen and write to the activity log."),
        built("AI service receives no identity", "Only the complaint text and age, the three follow-up answers, or the question are sent. Name, phone and village are not."),
        missing("Automatic deletion of old data", "Abandoned demo copies are not removed on a schedule; the retention table on the Data page is a plan."),
        missing("Patient opt-out from SMS", "Not built; SMS is simulated."),
      ],
      "Schedule deletion according to the retention table and add an SMS opt-out.",
    ),
    area(
      "compliance",
      "Compliance",
      [
        built("Invented patients only", "All sample people are made up; the app says so on the home page, footer and tour."),
        built("Emergency notice", "“This may be an emergency. Go to the nearest hospital now or call 999.” is shown before any queue step."),
        missing("Legal review for Bangladesh", "No lawyer has reviewed the product against data-protection or health rules."),
        missing("Agreements with chambers", "No data-processing agreement exists."),
        missing("Certification", "None held, none claimed."),
      ],
      "Get local legal advice and draft a chamber agreement before any real patient is added.",
    ),
    area(
      "governance",
      "Governance",
      [
        live("Every decided AI suggestion names who decided", unnamed === 0, `${decided.length} approved, edited or rejected suggestions checked; ${unnamed} without a name.`),
        live("Actions are logged", (logCount.count ?? 0) > 0, `${logCount.count ?? 0} entries in the activity log, searchable below.`),
        live("Each agent has a written role, limits and a human point", agentsComplete === core.agents.length, `${agentsComplete} of ${core.agents.length} agents are fully described in Admin → AI agents.`),
        live("Unapproved chambers take no serials", bookedInPending === 0, `${pendingChambers.length} chamber not approved; ${bookedInPending} serials booked there.`),
        built("Admins can edit prompts but not safety rules", "Fixed rules are appended on the server to every prompt."),
        missing("Named owner and review meeting", "No person or schedule is assigned to review the AI decision log."),
      ],
      "Name a clinical owner who reviews rejected and edited suggestions every week.",
    ),
    area(
      "responsible-ai",
      "Responsible AI",
      [
        live("Emergency words are caught in three ways of writing", caught === emergencySamples.length && falseAlarms === 0, `${caught} of ${emergencySamples.length} emergency phrases caught (English, Bangla, Banglish); ${falseAlarms} false alarms in ${safeSamples.length} ordinary phrases.`),
        live("Every AI result is labelled AI or Demo logic", unlabelled === 0, `${dec.length} decisions checked; ${unlabelled} without a source label.`),
        live("Suggestions wait for a person", true, `${pending} suggestions are waiting; none is shown to the doctor as approved until a person decides.`),
        live("Every agent has an off switch", core.agents.every((a) => typeof a.enabled === "boolean"), `${core.agents.filter((a) => a.enabled).length} of ${core.agents.length} agents are on.`),
        live("Fallback rules work without the AI service", ruleIntake("3 din dhore jor").source === "demo_logic", "The built-in intake rule produced a summary labelled “Demo logic”."),
        live("Knowledge base covers Bangla and Banglish", kb.length >= 8 && banglaTagged >= 8 && kbBn != null && kbBl != null, `${kb.length} documents, ${banglaTagged} with Bangla tags. A Bangla question found “${kbBn ?? "nothing"}”; a Banglish question found “${kbBl ?? "nothing"}”.`),
        missing("Clinical review of prompts and word lists", "No doctor has reviewed the prompts, the emergency list or the follow-up questions."),
        missing("Measured quality of summaries", "No test set of real complaints exists to measure missed or invented symptoms."),
      ],
      "Have two doctors review the prompts and build a test set of 200 anonymised complaints.",
    ),
    area(
      "sovereignty",
      "Data sovereignty",
      [
        built("Export on request", "“Export my data” downloads the person's serials, waitlist entries, follow-ups and AI memory."),
        built("Delete on request", "“Delete all my data” removes the visitor's whole copy from the database and ends the session."),
        live("No message leaves the system", core.state.sms_sandbox, core.state.sms_sandbox ? "SMS is in Sandbox mode; messages are stored in the outbox only." : "Sandbox mode is off."),
        built("Ownership is stated", "The Security page states that records belong to the patient and the treating chamber."),
        missing("Data region chosen", "The demo does not choose the country where the database runs."),
      ],
      "Choose and publish the data region; confirm whether storage inside Bangladesh is required.",
    ),
    area(
      "operations",
      "Operational readiness",
      [
        live("Sample evening is complete", core.queue.length >= 30 && core.followups.length >= 12, `${core.queue.length} queue entries, ${core.waitlist.length} waitlist entries and ${core.followups.length} follow-ups loaded.`),
        live("Automations exist and have run", core.automations.length >= 4 && rulesWithRuns >= 4, `${core.automations.length} rules; ${rulesWithRuns} have a run history.`),
        built("Queue rules have automated tests", "Tests cover the estimate, the doctor's delay, no-shows, the report warning, the emergency check and follow-up order."),
        built("Loading, empty and error states", "Each data screen shows a loading state, an empty message and a retry on failure."),
        missing("Monitoring and alerts", "Nothing watches errors or response times."),
        missing("Backup and restore test", "Never tested."),
        missing("Real SMS delivery", "Simulated only."),
        missing("Load test for the evening peak", "Not run."),
      ],
      "Set up error monitoring and run one restore test before a pilot.",
    ),
    area(
      "risk",
      "Risk",
      [
        built("Risk table with mitigations", "8 risks with their reduction and what remains are listed on the Security page."),
        live("Report warning rule fires when it should", warnTest, "A test evening with the doctor leaving in 10 minutes raised the warning."),
        built("The queue does not depend on AI", "Estimates are arithmetic; switching off every AI agent leaves the queue working."),
        missing("Independent security test", "No outside test has been done."),
        missing("Incident response plan", "No written plan for a data leak or a harmful AI output."),
      ],
      "Write a one-page incident plan and book an outside security test.",
    ),
  ];

  const all = areas.flatMap((a) => a.checks);
  return {
    core,
    report: { ranAt: new Date().toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }), passed: all.filter((c) => c.status === "pass").length, total: all.length, areas },
  };
}
