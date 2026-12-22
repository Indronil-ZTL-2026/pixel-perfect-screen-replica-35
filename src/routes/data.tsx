import { createFileRoute } from "@tanstack/react-router";

import { Cards } from "@/components/site/Deck";
import { DataTable, PageShell, Section } from "@/components/site/SiteChrome";

export const Route = createFileRoute("/data")({
  head: () => ({
    meta: [
      { title: "Niramoy data — sources, tables, lineage and retention" },
      { name: "description", content: "Every table in Niramoy with its fields, purpose and whether it holds personal data, plus sources, relationships, the lineage of one record and how long data is kept." },
      { property: "og:title", content: "Niramoy data" },
      { property: "og:description", content: "Data sources, all 17 tables, relationships, one record's lineage, the knowledge base and retention." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: DataPage,
});

const TABLES: [string, string, string, string][] = [
  ["demo_state", "clock_started_at, me_patient_id, memory_consent, country, default_language, currency, timezone, followup_days, report_visit_min, warn_slack_min, travel_min, sms_sandbox", "One row per visitor: the demo clock, consent and system settings", "Consent flag only"],
  ["chambers", "name, name_bn, address, address_bn, phone_masked, status, applied_min", "Chambers and their approval status", "No (business data)"],
  ["doctors", "name, name_bn, specialty, specialty_bn, degree, chamber_id, fee_bdt, next_free_in_days", "Doctors, fees in taka and next free day", "Professional data"],
  ["app_users", "name, role, phone_masked, works_at, status, last_active_min", "Staff and their role labels", "Yes: name, masked phone"],
  ["patients", "name, name_bn, phone_masked, age, sex, village, village_bn, guardian_id", "Patients and the family member who books for them", "Yes: identity"],
  ["chamber_sessions", "doctor_id, chamber_id, day_offset, starts_min, ends_min, resume_at_min, doctor_status, late_total_min, capacity, booked_base, report_priority, report_warning_closed", "One doctor's evening: hours, delay and lane order", "No"],
  ["queue_entries", "session_id, patient_id, booked_by, serial, lane, status, source, complaint, ai_summary, ai_reason, ai_source, summary_status, report_note, called_at_min, done_at_min, created_min", "Regular and report-lane serials with the complaint and its summary", "Yes: health data"],
  ["waitlist_entries", "doctor_id, patient_id, booked_by, complaint, status, offered_serial, offered_min, created_min", "Patients waiting for their own doctor and any offer made", "Yes: health data"],
  ["followups", "patient_id, doctor_id, visit_reason, visit_min, status, feeling, new_problem, taking_medicine, ai_summary, ai_reason, ai_source, summary_status, doctor_reply, answered_min, replied_min", "7-day questions, answers, summary and the doctor's reply", "Yes: health data"],
  ["ai_agents", "name, kind, purpose, role_text, inputs, outputs, limits, human_point, uses_live_ai, enabled, prompt, last_activity_min, sort", "Each agent's written role, switch and prompt", "No"],
  ["ai_decisions", "agent_id, subject, input, output, reason, confidence, source, status, decided_by, ref_type, ref_id, at_min", "Every AI result and who approved, edited or rejected it", "Yes: may quote complaints"],
  ["kb_docs", "title, title_bn, body, tags, enabled, updated_min", "Knowledge base documents and search tags", "No"],
  ["automations", "name, trigger_text, action_text, sample_message, enabled, sort", "“When this happens, do this” rules", "No"],
  ["automation_runs", "automation_id, at_min, mode, result, detail", "Run history of each rule, live or test", "May name a patient"],
  ["audit_log", "at_min, actor, role, area, action, detail", "Who did what and when", "Yes: names in details"],
  ["memory_items", "patient_id, kind, content, at_min", "What the AI remembers about a patient, with consent", "Yes"],
  ["sms_outbox", "to_name, to_masked, body, reason, at_min", "Simulated SMS messages (Sandbox)", "Yes: name, masked phone"],
];

function DataPage() {
  return (
    <PageShell eyebrow="Data" title="What Niramoy stores, and why" intro="All patients in this demo are invented. Every table carries the owner of the row (demo_id) and its own id; those two columns are left out of the lists below.">
      <Section title="Data sources">
        <Cards
          cols={3}
          items={[
            { title: "Typed by people", text: "Bookings, complaints in the patient's own words, report notes, follow-up answers, assistant queue actions, doctor replies and admin changes." },
            { title: "Produced by the system", text: "Queue estimates, AI summaries, routing records, automation runs, the activity log and simulated SMS." },
            { title: "Sample data", text: "3 doctors, 2 chambers in Barishal, 1 assistant, 32 patients in tonight's queue, 6 on the waitlist, 5 in the report lane, 12 follow-ups, 25 AI decisions and 40 log entries, copied privately for each visitor." },
          ]}
        />
      </Section>

      <Section title="APIs">
        <DataTable
          caption="APIs used"
          head={["API", "Used for", "Called from", "Status"]}
          rows={[
            ["Database data API", "All reads and writes of the 17 tables", "Browser, as the signed-in visitor, limited by row-level rules", "Live"],
            ["Demo functions: ensure_demo, reset_demo, delete_my_demo", "Create, reset or delete a visitor's private copy", "Browser, signed-in visitors only", "Live"],
            ["AI gateway (language model)", "Intake summary, follow-up summary, knowledge answers", "Server functions only", "Live, with rule fallback"],
            ["SMS provider", "Delay notices, waitlist offers, report lane, follow-up", "Would be server only", "Sandbox (simulated)"],
            ["Mobile payment (bKash, Nagad)", "Paying the doctor's fee", "Would be server only", "Sandbox (not built)"],
            ["Maps", "Travel time from home", "Would be server only", "Sandbox (patient sets minutes by hand)"],
          ]}
        />
      </Section>

      <Section title="Ingestion steps" lead="How a piece of information enters the system.">
        <ol className="grid gap-3 md:grid-cols-2">
          {[
            "Validate in the browser: required fields, length limits and the emergency word check.",
            "Write the row to the database as the visitor; row-level rules reject any row not tagged with their own id.",
            "For free text, validate again on the server and repeat the emergency check before calling the AI service.",
            "Store the AI result next to the original text, never instead of it, with its source (AI or Demo logic) and status “pending”.",
            "Record the event in the AI decision log and the activity log.",
            "Recalculate anything derived (queue estimates, follow-up order) from the stored rows at read time; derived numbers are never stored.",
          ].map((text, i) => (
            <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Tables" lead="17 tables. Times are stored as minutes on the demo clock, where 0 is 8:00 PM on the demo evening.">
        <DataTable caption="All tables" head={["Table", "Fields", "Purpose", "Personal data?"]} rows={TABLES.map(([name, fields, purpose, personal]) => [<code key={name}>{name}</code>, <span key="f" className="text-xs leading-relaxed">{fields}</span>, purpose, personal])} />
      </Section>

      <Section title="Relationships">
        <DataTable
          caption="Relationships"
          head={["From", "To", "Meaning"]}
          rows={[
            ["doctors.chamber_id", "chambers", "A doctor sits in one chamber"],
            ["chamber_sessions.doctor_id, chamber_id", "doctors, chambers", "One evening of one doctor in one chamber"],
            ["queue_entries.session_id", "chamber_sessions", "A serial belongs to one evening"],
            ["queue_entries.patient_id, booked_by", "patients", "Who the serial is for and who booked it"],
            ["waitlist_entries.doctor_id, patient_id", "doctors, patients", "A patient waits for their own doctor"],
            ["followups.patient_id, doctor_id", "patients, doctors", "The day-7 check for one visit"],
            ["patients.guardian_id", "patients", "A family member who books for the patient"],
            ["ai_decisions.agent_id", "ai_agents", "Which agent produced the result"],
            ["ai_decisions.ref_type, ref_id", "queue_entries, followups, kb_docs, chamber_sessions", "The record the result is about"],
            ["automation_runs.automation_id", "automations", "One run of one rule"],
            ["memory_items.patient_id", "patients", "What is remembered about one patient"],
          ]}
        />
        <p className="mt-3 text-muted-foreground">All relationships are enforced together with the owner column, so a row can only point to rows in the same visitor's copy. Each foreign key and each list order has an index.</p>
      </Section>

      <Section title="Lineage of one record" lead="Rahima Begum, serial 15 tonight, from her own words to the doctor's eyes.">
        <ol className="space-y-3">
          {[
            ["Input", "Rahima types “3 din dhore jor ar kashi, rate jor bere jay”. Stored in queue_entries.complaint, unchanged."],
            ["Safety check", "No emergency word is found, so the request continues."],
            ["Routing", "The Coordinator logs “Booking text routed → Intake Agent” in ai_decisions with status “logged”."],
            ["AI suggestion", "The Intake Agent returns “Fever and cough for 3 days, fever higher at night. No breathing trouble reported.” Stored in queue_entries.ai_summary with summary_status “pending”, and in ai_decisions with input, output, reason and confidence."],
            ["Human decision", "Shahin Alam, the assistant, taps Approve. queue_entries.summary_status becomes “approved”; the ai_decisions row records “Shahin Alam (assistant)”; audit_log records “Approved AI suggestion”."],
            ["Use", "When serial 15 is called, the doctor's screen shows the approved summary above the patient's own words."],
            ["Follow-up", "Seven days later a followups row asks three questions; the answers, the Follow-up Agent's summary and the doctor's reply are stored on that same row."],
          ].map(([step, text], i) => (
            <li key={step} className="grid gap-1 rounded-2xl border border-border bg-card p-4 shadow-soft sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
              <span className="font-bold text-primary-deep">
                {i + 1}. {step}
              </span>
              <span className="text-muted-foreground">{text}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Knowledge base contents">
        <ul className="grid gap-2 sm:grid-cols-2">
          {[
            "How the live queue and time estimate work",
            "Booking a serial and joining the waitlist",
            "Report fast lane",
            "7-day follow-up",
            "Emergency signs: go to hospital now",
            "Fees and payment",
            "Chamber hours and places",
            "What to bring to the chamber",
            "Privacy, consent and what the AI remembers",
            "Cancelling or changing a serial",
          ].map((title, i) => (
            <li key={title} className="rounded-2xl border border-border bg-card p-3">
              <span className="font-semibold text-primary">{i + 1}.</span> {title}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-muted-foreground">Each document has an English and a Bangla title, a short body and search tags in English, Bangla and Banglish. Admins can add, edit, hide and delete documents.</p>
      </Section>

      <Section title="How long data is kept">
        <DataTable
          caption="Retention"
          head={["Data", "In this demo", "Planned for a real launch"]}
          rows={[
            ["A visitor's whole demo copy", "Until the visitor resets or deletes it; “Delete all my data” removes it at once", "Not applicable"],
            ["Queue and waitlist entries", "Same as above", "Kept 12 months, then names removed and only counts kept"],
            ["Complaints, summaries and follow-ups", "Same as above", "Kept as long as the chamber's own records require, deleted on the patient's request where the law allows"],
            ["AI memory", "Until the patient deletes it or withdraws consent", "Same, plus automatic removal after 12 months without a visit"],
            ["AI decision log and activity log", "Same as the demo copy", "Kept 24 months for review, then archived"],
            ["SMS outbox", "Same as the demo copy", "Message text kept 90 days"],
          ]}
        />
        <p className="mt-3 text-muted-foreground">The demo does not yet delete abandoned demo copies automatically. That is listed as a gap on the Audit page.</p>
      </Section>
    </PageShell>
  );
}
