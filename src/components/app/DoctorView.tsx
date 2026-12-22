import { ListChecks, MessageCircleHeart, Stethoscope } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Tables } from "@/integrations/supabase/types";
import { decideSummary, replyFollowup, REPLY_TEXT, useAct, type Ctx } from "@/lib/actions";
import { LIVE_SESSION_ID, patientOf, settingsOf } from "@/lib/demo";
import { clock, when } from "@/lib/format";
import { sessionStats } from "@/lib/queue";
import { followupPriority } from "@/lib/rules";

import { AiSuggestion, Chip, EmptyState, Pager, Panel, type SummaryStatus } from "./shared";

const PAGE = 5;

function Summary({ entry }: { entry: Tables<"queue_entries"> }) {
  if (entry.lane === "report") return <p className="mt-2 text-base">Report visit: {entry.report_note}</p>;
  if (!entry.ai_summary || entry.summary_status === "none") return <p className="mt-2 text-base">“{entry.complaint}”</p>;
  if (entry.summary_status === "rejected") return <p className="mt-2 text-base">Patient's own words: “{entry.complaint}”</p>;
  return (
    <div className="mt-2">
      <AiSuggestion agent="Intake Agent" text={entry.ai_summary} reason={entry.ai_reason ?? ""} source={entry.ai_source} status={entry.summary_status as SummaryStatus} canDecide={false} />
      <p className="mt-1.5 text-sm text-muted-foreground">Patient's own words: “{entry.complaint}”</p>
    </div>
  );
}

export function DoctorView({ ctx }: { ctx: Ctx }) {
  const { core, now } = ctx;
  const { run, busy } = useAct();
  const [page, setPage] = useState(1);
  const session = core.sessions.find((s) => s.id === LIVE_SESSION_ID);
  if (!session) return <EmptyState>Tonight's session was not found. Use “Reset demo data”.</EmptyState>;
  const stats = sessionStats(core.queue, session, now, settingsOf(core));
  const serving = core.queue.find((e) => e.session_id === session.id && e.status === "serving");
  const order = session.report_priority ? [...stats.waitingReport, ...stats.waitingRegular] : [...stats.waitingRegular, ...stats.waitingReport];
  const upcoming = order.slice(0, 3).map((lite) => core.queue.find((e) => e.id === lite.id)).filter((e): e is Tables<"queue_entries"> => e != null);
  const followups = core.followups
    .filter((f) => f.doctor_id === session.doctor_id && f.status === "answered")
    .sort((a, b) => followupPriority(a) - followupPriority(b) || (b.answered_min ?? 0) - (a.answered_min ?? 0));
  const waitingReply = followups.filter((f) => !f.doctor_reply).length;
  const pages = Math.max(1, Math.ceil(followups.length / PAGE));
  const current = Math.min(page, pages);
  const servingPerson = serving ? patientOf(core, serving.patient_id) : undefined;

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-3xl font-bold text-primary-deep">Good evening, Dr. Farhana Rahman</h1>
        <p className="mt-1 text-muted-foreground">
          {stats.waitingRegular.length} regular and {stats.waitingReport.length} report patients waiting · expected finish {clock(stats.finishAll)} · you leave at {clock(session.ends_min)}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="With you now" icon={<Stethoscope />}>
          {serving ? (
            <>
              <p className="text-xl font-bold">
                {serving.lane === "report" ? `R${serving.serial}` : `Serial ${serving.serial}`} · {servingPerson?.name}
              </p>
              <p className="text-muted-foreground">
                {servingPerson?.age} years · {servingPerson?.sex === "F" ? "Female" : "Male"} · {servingPerson?.village}
              </p>
              <Summary entry={serving} />
            </>
          ) : (
            <EmptyState>No patient is in the room. The assistant calls the next one.</EmptyState>
          )}
        </Panel>
        <Panel title="Next three" icon={<ListChecks />}>
          {upcoming.length === 0 ? <EmptyState>Nobody else is waiting tonight.</EmptyState> : null}
          <ul className="space-y-3">
            {upcoming.map((e) => {
              const p = patientOf(core, e.patient_id);
              return (
                <li key={e.id} className="rounded-2xl border border-border p-3">
                  <p className="font-semibold">
                    {e.lane === "report" ? `R${e.serial}` : `Serial ${e.serial}`} · {p?.name} <span className="font-normal text-muted-foreground">· {p?.age} years</span>
                  </p>
                  <p className="text-sm text-muted-foreground">{e.lane === "report" ? `Report visit: ${e.report_note ?? ""}` : e.summary_status === "approved" || e.summary_status === "edited" ? e.ai_summary : `“${e.complaint}”`}</p>
                  {e.lane === "regular" && e.summary_status === "pending" ? <Chip tone="coral">AI summary waiting for the assistant's check</Chip> : null}
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <Panel title={`7-day follow-ups (${waitingReply} waiting for your reply)`} icon={<MessageCircleHeart />}>
        <p className="mb-4 text-muted-foreground">“Worse” answers are first, then stopped medicine, then new problems. The Follow-up Agent only summarises; you choose the reply.</p>
        {followups.length === 0 ? <EmptyState>No follow-up answers yet.</EmptyState> : null}
        <ul className="space-y-4">
          {followups.slice((current - 1) * PAGE, current * PAGE).map((f) => {
            const p = patientOf(core, f.patient_id);
            const worse = f.feeling === "worse";
            return (
              <li key={f.id} className={`rounded-2xl border p-4 ${worse && !f.doctor_reply ? "border-coral bg-coral-soft/50" : "border-border bg-card"}`}>
                <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                  {p?.name}
                  <Chip tone={worse ? "coral" : f.feeling === "same" ? "muted" : "teal"}>{worse ? "Worse" : f.feeling === "same" ? "Same" : "Better"}</Chip>
                  {f.taking_medicine === false ? <Chip tone="coral">Not taking medicine</Chip> : null}
                </p>
                <p className="text-sm text-muted-foreground">
                  {p?.age} years · {p?.phone_masked} · visit 7 days ago for {f.visit_reason.toLowerCase()} · answered {when(f.answered_min ?? 0)}
                </p>
                {f.new_problem ? <p className="mt-2 text-base">New problem, in the patient's words: “{f.new_problem}”</p> : null}
                {f.ai_summary ? (
                  <div className="mt-3">
                    <AiSuggestion
                      agent="Follow-up Agent"
                      text={f.ai_summary}
                      reason={f.ai_reason ?? ""}
                      source={f.ai_source}
                      status={f.summary_status as SummaryStatus}
                      canDecide
                      busy={busy != null}
                      onDecide={(decision, text) =>
                        void run(
                          "summary",
                          () =>
                            decideSummary(ctx, {
                              kind: "followup",
                              id: f.id,
                              status: decision,
                              text,
                              subject: `Follow-up summary: ${p?.name ?? "patient"}`,
                              original: `${f.feeling ?? ""}; ${f.new_problem || "no new problem"}`,
                              reason: f.ai_reason ?? "",
                              source: f.ai_source === "ai" ? "ai" : "demo_logic",
                              role: "doctor",
                            }),
                          "Decision saved to the AI decision log",
                        )
                      }
                    />
                  </div>
                ) : null}
                {f.doctor_reply ? (
                  <p className="mt-3 font-semibold text-primary">
                    You replied: {REPLY_TEXT[f.doctor_reply]?.en} · {when(f.replied_min ?? 0)}
                  </p>
                ) : (
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    {(["continue", "call_me", "come_back"] as const).map((reply) => (
                      <Button key={reply} size="xl" variant={reply === "continue" ? "soft" : reply === "come_back" && worse ? "coral" : "outline"} disabled={busy != null} onClick={() => void run("reply", () => replyFollowup(ctx, f, reply), `Reply sent to ${p?.name ?? "patient"}`)}>
                        {reply === "continue" ? "Continue" : reply === "call_me" ? "Call me" : "Come back"}
                      </Button>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        <Pager page={current} pages={pages} onPage={setPage} />
      </Panel>
    </div>
  );
}
