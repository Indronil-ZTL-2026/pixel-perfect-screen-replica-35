import { useQuery } from "@tanstack/react-query";
import { AlarmClock, ChevronRight, ClipboardList, FileCheck2, Hourglass, MessageSquare, Smartphone, Stethoscope, Timer, UserCheck, Users } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { acceptOffer, callEntry, cancelEntry, decideReportWarning, decideSummary, declineOffer, doctorBack, doctorLate, freedSerials, markNoShow, nextPatient, nextUp, offerSerial, recallEntry, setReportPriority, skipEntry, useAct, type Ctx } from "@/lib/actions";
import { LIVE_SESSION_ID, patientOf, settingsOf } from "@/lib/demo";
import { clock, range, when } from "@/lib/format";
import { estimateFor, estimateReason, sessionStats } from "@/lib/queue";
import type { AiSource } from "@/lib/rules";

import { AiSuggestion, Chip, EmptyState, Pager, Panel, SandboxBadge, type SummaryStatus } from "./shared";

const PAGE = 8;

const STATUS: Record<string, { label: string; tone: "muted" | "teal" | "coral" | "solid" }> = {
  waiting: { label: "Waiting", tone: "teal" },
  serving: { label: "With the doctor", tone: "solid" },
  done: { label: "Done", tone: "muted" },
  skipped: { label: "Skipped", tone: "coral" },
  no_show: { label: "No-show", tone: "coral" },
  cancelled: { label: "Cancelled", tone: "muted" },
};

export function AssistantView({ ctx }: { ctx: Ctx }) {
  const { core, now } = ctx;
  const { run, busy } = useAct();
  const [filter, setFilter] = useState<"active" | "finished" | "all">("active");
  const [page, setPage] = useState(1);
  const session = core.sessions.find((s) => s.id === LIVE_SESSION_ID);
  const sms = useQuery({
    queryKey: ["sms-latest"],
    queryFn: async () => {
      const res = await supabase.from("sms_outbox").select("*").order("at_min", { ascending: false }).order("id", { ascending: false }).limit(4);
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
  });
  if (!session) return <EmptyState>Tonight's session was not found. Use “Reset demo data”.</EmptyState>;

  const stats = sessionStats(core.queue, session, now, settingsOf(core));
  const entries = core.queue.filter((e) => e.session_id === session.id);
  const regular = entries.filter((e) => e.lane === "regular").sort((a, b) => a.serial - b.serial);
  const reportLane = entries.filter((e) => e.lane === "report").sort((a, b) => a.serial - b.serial);
  const shown = regular.filter((e) => (filter === "all" ? true : filter === "active" ? ["waiting", "serving", "skipped"].includes(e.status) : ["done", "no_show", "cancelled"].includes(e.status)));
  const pages = Math.max(1, Math.ceil(shown.length / PAGE));
  const current = Math.min(page, pages);
  const visible = shown.slice((current - 1) * PAGE, current * PAGE);
  const next = nextUp(core);
  const nextPerson = next ? patientOf(core, next.patient_id) : undefined;
  const serving = entries.find((e) => e.status === "serving") ?? null;
  const servingPerson = serving ? patientOf(core, serving.patient_id) : undefined;
  const freed = freedSerials(core);
  const waitlist = core.waitlist.filter((w) => w.doctor_id === session.doctor_id && ["waiting", "offered"].includes(w.status));
  const reportAgentOn = core.agents.find((a) => a.id === "report")?.enabled ?? false;
  const overrun = stats.finishAll > session.ends_min;
  const rahima = entries.find((e) => e.patient_id === core.state.me_patient_id && e.lane === "regular" && ["waiting", "serving", "skipped"].includes(e.status));
  const rahimaEst = rahima ? estimateFor(stats, rahima.id, now, core.state.travel_min) : null;
  const tag = (e: Tables<"queue_entries">) => (e.lane === "report" ? `R${e.serial}` : String(e.serial));

  const warningText = `The report lane would be reached at ${clock(stats.reportDoneAt ?? 0)}, only ${Math.max(0, Math.round(stats.slackMin ?? 0))} minutes before the doctor leaves at ${clock(session.ends_min)}.`;
  const tiles = [
    { icon: Stethoscope, label: "Doctor", value: stats.lateMin > 0 ? `Late, back ${clock(session.resume_at_min ?? now)}` : serving ? "With a patient" : "In the chamber", alert: stats.lateMin > 0 },
    { icon: UserCheck, label: "Now serving", value: serving ? `${tag(serving)} · ${servingPerson?.name ?? ""}` : "Nobody", alert: false },
    { icon: Hourglass, label: "Still waiting", value: `${stats.waitingRegular.length} regular · ${stats.waitingReport.length} report`, alert: false },
    { icon: AlarmClock, label: "Expected finish", value: `${clock(stats.finishAll)} (doctor leaves ${clock(session.ends_min)})`, alert: overrun },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-3xl font-bold text-primary-deep">Tonight at Sadar Road Chamber</h1>
        <p className="mt-1 text-muted-foreground">Shahin Alam, chamber assistant · Dr. Farhana Rahman (Medicine) · a visit takes about {Math.round(stats.avgVisit)} minutes tonight</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className={`rounded-2xl border p-4 shadow-soft ${tile.alert ? "border-coral bg-coral-soft" : "border-border bg-card"}`}>
            <dt className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
              <tile.icon className="size-4" /> {tile.label}
            </dt>
            <dd className={`mt-1 text-lg font-bold ${tile.alert ? "text-coral-foreground" : "text-primary-deep"}`}>{tile.value}</dd>
          </div>
        ))}
      </dl>

      <Panel title="Move the queue" icon={<ChevronRight />}>
        <div className="grid gap-3 lg:grid-cols-[1.2fr_1fr]">
          <Button size="xl" className="h-16 text-lg" disabled={busy != null || (!serving && !next)} onClick={() => void run("next", () => nextPatient(ctx), next ? `Called ${tag(next)}` : "Queue finished")}>
            <ChevronRight /> {next ? `Next patient: ${tag(next)} · ${nextPerson?.name ?? ""}` : serving ? "Finish the last patient" : "Nobody is waiting"}
          </Button>
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
              <Timer className="size-4" /> Doctor is late
            </p>
            <div className="grid grid-cols-4 gap-2">
              {[10, 15, 30].map((m) => (
                <Button key={m} variant="outline" size="xl" disabled={busy != null} aria-label={`Doctor is late by ${m} minutes`} onClick={() => void run("late", () => doctorLate(ctx, m), `Every estimate moved ${m} minutes later`)}>
                  +{m} min
                </Button>
              ))}
              <Button variant="soft" size="xl" disabled={busy != null || stats.lateMin <= 0} onClick={() => void run("back", () => doctorBack(ctx), "Doctor is back. Estimates updated.")}>
                Is here
              </Button>
            </div>
          </div>
        </div>
      </Panel>

      {stats.reportWarning && !session.report_warning_closed && reportAgentOn ? (
        <Panel tone="alert" title="Report patients may miss the doctor" icon={<FileCheck2 />}>
          <AiSuggestion
            agent="Report Agent"
            text={`See the ${stats.waitingReport.length} report patients first, before the next regular patient.`}
            reason={warningText}
            source="demo_logic"
            status="pending"
            canDecide
            busy={busy != null}
            onDecide={(status, text) => void run("report-warning", () => decideReportWarning(ctx, { status, warning: warningText, text, reason: warningText }), status === "rejected" ? "Suggestion rejected" : "Report patients moved to the front")}
          />
        </Panel>
      ) : null}

      <Panel
        title={`Tonight's queue (${regular.filter((e) => e.status !== "cancelled").length} patients)`}
        icon={<ClipboardList />}
        action={
          <div role="group" aria-label="Filter the queue" className="inline-flex rounded-full bg-secondary p-0.5 text-sm font-semibold">
            {(["active", "finished", "all"] as const).map((f) => (
              <button
                key={f}
                type="button"
                aria-pressed={filter === f}
                onClick={() => {
                  setFilter(f);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1.5 capitalize ${filter === f ? "bg-primary text-primary-foreground" : "text-secondary-foreground"}`}
              >
                {f === "active" ? "Waiting" : f}
              </button>
            ))}
          </div>
        }
      >
        {visible.length === 0 ? <EmptyState>No patients in this list.</EmptyState> : null}
        <ul className="space-y-3">
          {visible.map((e) => (
            <QueueRow key={e.id} ctx={ctx} entry={e} est={estimateFor(stats, e.id, now, core.state.travel_min)} run={run} busy={busy != null} />
          ))}
        </ul>
        <Pager page={current} pages={pages} onPage={setPage} />
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title={`Waitlist (${waitlist.length})`} icon={<Users />}>
          {freed.length > 0 ? (
            <p className="mb-3 rounded-2xl bg-coral-soft p-3 font-semibold text-coral-foreground">Serial {freed.join(", ")} is free after a cancellation. Offer it with one tap.</p>
          ) : (
            <p className="mb-3 text-muted-foreground">No freed serial right now. When a patient cancels, it appears here.</p>
          )}
          {waitlist.length === 0 ? <EmptyState>Nobody is on the waitlist.</EmptyState> : null}
          <ul className="space-y-3">
            {waitlist.map((w, i) => {
              const p = patientOf(core, w.patient_id);
              return (
                <li key={w.id} className="rounded-2xl border border-border p-3">
                  <p className="font-semibold">
                    {i + 1}. {p?.name} <span className="font-normal text-muted-foreground">· {p?.phone_masked}</span>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Joined {when(w.created_min)} · “{w.complaint}”
                  </p>
                  {w.status === "offered" ? (
                    <div className="mt-2">
                      <Chip tone="coral">Serial {w.offered_serial} offered · waiting for the patient</Chip>
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Button disabled={busy != null} onClick={() => void run("accept", () => acceptOffer(ctx, w, "assistant"), "Serial given")}>
                          Accepted by phone
                        </Button>
                        <Button variant="outline" disabled={busy != null} onClick={() => void run("decline", () => declineOffer(ctx, w, "assistant"), "Offer withdrawn")}>
                          Withdraw offer
                        </Button>
                      </div>
                    </div>
                  ) : freed[0] != null ? (
                    <Button className="mt-2 w-full" disabled={busy != null} onClick={() => void run("offer", () => offerSerial(ctx, w, freed[0] ?? 0), `Serial ${freed[0]} offered to ${p?.name ?? "patient"}`)}>
                      Offer serial {freed[0]}
                    </Button>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </Panel>

        <Panel
          title={`Report lane (${stats.waitingReport.length})`}
          icon={<FileCheck2 />}
          action={
            <label className="flex items-center gap-2 text-sm font-semibold">
              Reports first
              <Switch checked={session.report_priority} disabled={busy != null} onCheckedChange={(on) => void run("priority", () => setReportPriority(ctx, on), "Order updated")} />
            </label>
          }
        >
          <p className="mb-3 text-muted-foreground">
            About {core.state.report_visit_min} minutes each. {stats.reportDoneAt != null ? `Lane finishes about ${clock(stats.reportDoneAt)}; doctor leaves ${clock(session.ends_min)}.` : ""}
          </p>
          {reportLane.filter((e) => ["waiting", "serving"].includes(e.status)).length === 0 ? <EmptyState>No report patients are waiting.</EmptyState> : null}
          <ul className="space-y-3">
            {reportLane
              .filter((e) => ["waiting", "serving"].includes(e.status))
              .map((e) => {
                const p = patientOf(core, e.patient_id);
                const est = estimateFor(stats, e.id, now, core.state.travel_min);
                return (
                  <li key={e.id} className="rounded-2xl border border-border p-3">
                    <p className="font-semibold">
                      R{e.serial} · {p?.name} {e.status === "serving" ? <Chip tone="solid">With the doctor</Chip> : null}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {e.report_note} {est ? `· about ${range(est.low, est.high)}` : ""}
                    </p>
                    {e.status === "waiting" ? (
                      <div className="mt-2 grid grid-cols-2 gap-2">
                        <Button disabled={busy != null} onClick={() => void run("call", () => callEntry(ctx, e.id), `Called R${e.serial}`)}>
                          Call now
                        </Button>
                        <Button variant="outline" disabled={busy != null} onClick={() => void run("noshow", () => markNoShow(ctx, e), "Marked no-show")}>
                          No-show
                        </Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="What the patient sees now" icon={<Smartphone />}>
          {rahima && rahimaEst ? (
            <>
              <p className="text-muted-foreground">Rahima Begum, serial {rahima.serial}. Her phone shows:</p>
              <p className="mt-2 font-display text-3xl font-bold text-primary-deep" data-testid="preview-range">
                {range(rahimaEst.low, rahimaEst.high)}
              </p>
              <p className="mt-1 font-semibold text-coral-foreground">{rahimaEst.leaveAt <= now ? "Leave home now" : `Leave home at ${clock(rahimaEst.leaveAt)}`}</p>
              <p className="mt-2 text-sm text-muted-foreground">
                <span className="font-semibold text-primary">Queue Agent:</span> {estimateReason(stats, rahimaEst.ahead, "en")}
              </p>
            </>
          ) : (
            <EmptyState>{rahima ? "Rahima Begum is with the doctor or was skipped." : "Rahima Begum has no waiting serial tonight."}</EmptyState>
          )}
        </Panel>
        <Panel title="Messages sent" icon={<MessageSquare />} action={<SandboxBadge />}>
          {sms.isLoading ? <p className="text-muted-foreground">Loading messages…</p> : null}
          {sms.isError ? <p role="alert" className="text-coral-foreground">Messages could not be loaded.</p> : null}
          {sms.data && sms.data.length === 0 ? <EmptyState>No messages yet.</EmptyState> : null}
          <ul className="space-y-2">
            {(sms.data ?? []).map((m) => (
              <li key={m.id} className="rounded-2xl bg-muted/60 p-3 text-sm">
                <p className="font-semibold">
                  {m.to_name} <span className="font-normal text-muted-foreground">· {when(m.at_min)}</span>
                </p>
                <p className="text-muted-foreground">{m.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted-foreground">SMS is simulated. No real message leaves this demo.</p>
        </Panel>
      </div>
    </div>
  );
}

function QueueRow({ ctx, entry, est, run, busy }: { ctx: Ctx; entry: Tables<"queue_entries">; est: ReturnType<typeof estimateFor>; run: ReturnType<typeof useAct>["run"]; busy: boolean }) {
  const p = patientOf(ctx.core, entry.patient_id);
  const status = STATUS[entry.status] ?? { label: entry.status, tone: "muted" as const };
  return (
    <li className={`rounded-2xl border p-3 sm:p-4 animate-queue-pop ${entry.status === "serving" ? "border-primary bg-secondary/60" : "border-border bg-card"}`}>
      <div className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3">
        <span className={`flex size-14 shrink-0 items-center justify-center rounded-2xl font-display text-2xl font-bold ${entry.status === "serving" ? "bg-primary text-primary-foreground" : "bg-secondary text-primary"}`}>{entry.serial}</span>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-lg font-semibold">
            {p?.name} <span className="text-base font-normal text-muted-foreground">{p?.name_bn}</span>
            <Chip tone={status.tone}>{status.label}</Chip>
            {entry.source === "waitlist" ? <Chip tone="teal">From waitlist</Chip> : null}
          </p>
          <p className="text-sm text-muted-foreground">
            {p?.age} years · {p?.sex === "F" ? "Female" : "Male"} · {p?.village} · {p?.phone_masked}
            {est && entry.status === "waiting" ? ` · about ${range(est.low, est.high)}` : ""}
          </p>
          {entry.complaint ? <p className="mt-1.5 text-base">“{entry.complaint}”</p> : null}
        </div>
      </div>
      {entry.ai_summary && entry.summary_status !== "none" ? (
        <div className="mt-3">
          <AiSuggestion
            agent="Intake Agent"
            text={entry.ai_summary}
            reason={entry.ai_reason ?? "Shortened from the patient's own words."}
            source={entry.ai_source}
            status={entry.summary_status as SummaryStatus}
            canDecide
            busy={busy}
            onDecide={(decision, text) =>
              void run(
                "summary",
                () =>
                  decideSummary(ctx, {
                    kind: "queue_entry",
                    id: entry.id,
                    status: decision,
                    text,
                    subject: `Intake summary for serial ${entry.serial}`,
                    original: entry.complaint,
                    reason: entry.ai_reason ?? "",
                    source: (entry.ai_source === "ai" ? "ai" : "demo_logic") satisfies AiSource,
                    role: "assistant",
                  }),
                "Decision saved to the AI decision log",
              )
            }
          />
        </div>
      ) : null}
      {entry.status === "waiting" ? (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Button disabled={busy} onClick={() => void run("call", () => callEntry(ctx, entry.id), `Called serial ${entry.serial}`)}>
            Call now
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void run("skip", () => skipEntry(ctx, entry), `Serial ${entry.serial} skipped`)}>
            Skip
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void run("noshow", () => markNoShow(ctx, entry), `Serial ${entry.serial} marked no-show`)}>
            No-show
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void run("cancel", () => cancelEntry(ctx, entry, "assistant"), `Serial ${entry.serial} cancelled and freed`)}>
            Cancel serial
          </Button>
        </div>
      ) : null}
      {entry.status === "skipped" ? (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button disabled={busy} onClick={() => void run("recall", () => recallEntry(ctx, entry), `Serial ${entry.serial} is back in the queue`)}>
            Patient arrived: call back
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => void run("noshow", () => markNoShow(ctx, entry), `Serial ${entry.serial} marked no-show`)}>
            No-show
          </Button>
        </div>
      ) : null}
    </li>
  );
}
