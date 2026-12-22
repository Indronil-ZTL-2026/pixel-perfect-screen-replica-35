import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bot, FlaskConical, Plus, Save, Trash2 } from "lucide-react";
import { useState } from "react";

import { AiLabel, Chip, EmptyState, Pager, Panel, SandboxBadge } from "@/components/app/shared";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { decideChamber, deleteKbDoc, saveKbDoc, savePrompt, saveSettings, setUserRole, setUserStatus, testAutomation, toggleAgent, toggleAutomation, toggleKbDoc, useAct, type Ctx } from "@/lib/actions";
import { pct, when } from "@/lib/format";
import { SAFETY_RULES_TEXT } from "@/lib/safety-text";

import { ActivityLog } from "./ActivityLog";

type Countable = "patients" | "ai_decisions" | "audit_log" | "sms_outbox" | "kb_docs";

async function count(table: Countable): Promise<number> {
  const res = await supabase.from(table).select("id", { count: "exact", head: true });
  if (res.error) throw new Error(res.error.message);
  return res.count ?? 0;
}

async function countPendingDecisions(): Promise<number> {
  const res = await supabase.from("ai_decisions").select("id", { count: "exact", head: true }).eq("status", "pending");
  if (res.error) throw new Error(res.error.message);
  return res.count ?? 0;
}

export function Overview({ ctx }: { ctx: Ctx }) {
  const { core } = ctx;
  const counts = useQuery({
    queryKey: ["admin-counts"],
    queryFn: async () => {
      const [patients, decisions, pending, log, sms, docs] = await Promise.all([count("patients"), count("ai_decisions"), countPendingDecisions(), count("audit_log"), count("sms_outbox"), count("kb_docs")]);
      return { patients, decisions, pending, log, sms, docs };
    },
  });
  const tonight = core.queue.filter((e) => e.session_id === "s1" && e.lane === "regular" && e.status !== "cancelled").length;
  const worse = core.followups.filter((f) => f.feeling === "worse").length;
  const c = counts.data;
  const tiles = [
    { label: "Chambers", value: `${core.chambers.filter((x) => x.status === "approved").length} approved · ${core.chambers.filter((x) => x.status === "pending").length} pending` },
    { label: "Doctors", value: String(core.doctors.length) },
    { label: "Patients on record", value: c ? String(c.patients) : "…" },
    { label: "In tonight's queue", value: String(tonight) },
    { label: "On the waitlist", value: String(core.waitlist.filter((w) => ["waiting", "offered"].includes(w.status)).length) },
    { label: "In the report lane", value: String(core.queue.filter((e) => e.lane === "report" && e.status === "waiting").length) },
    { label: "Follow-ups", value: `${core.followups.length} · ${worse} worse` },
    { label: "AI decisions", value: c ? `${c.decisions} · ${c.pending} waiting` : "…" },
    { label: "AI agents switched on", value: `${core.agents.filter((a) => a.enabled).length} of ${core.agents.length}` },
    { label: "Knowledge documents", value: c ? String(c.docs) : "…" },
    { label: "Activity log entries", value: c ? String(c.log) : "…" },
    { label: "Sandbox SMS sent", value: c ? String(c.sms) : "…" },
  ];
  return (
    <div className="space-y-5">
      {counts.isError ? <p role="alert" className="text-coral-foreground">Some numbers could not be loaded.</p> : null}
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
            <dt className="text-sm text-muted-foreground">{tile.label}</dt>
            <dd className="mt-1 font-display text-xl font-bold text-primary-deep">{tile.value}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel title="Needs your attention">
          <ul className="space-y-2">
            <li className="rounded-2xl bg-muted/60 p-3">
              <span className="font-semibold">{core.chambers.filter((x) => x.status === "pending").length} chamber</span> waiting for approval.{" "}
              <Link to="/admin" search={{ section: "approvals" }} className="font-semibold text-primary underline underline-offset-4">
                Open approvals
              </Link>
            </li>
            <li className="rounded-2xl bg-muted/60 p-3">
              <span className="font-semibold">{c?.pending ?? "…"} AI suggestions</span> waiting for a doctor or assistant.{" "}
              <Link to="/admin" search={{ section: "decisions" }} className="font-semibold text-primary underline underline-offset-4">
                Open the decision log
              </Link>
            </li>
            <li className="rounded-2xl bg-muted/60 p-3">
              <span className="font-semibold">{worse} follow-ups marked worse.</span> The doctor sees them first.
            </li>
          </ul>
        </Panel>
        <Panel title="Safety rules in force">
          <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground">
            <li>AI never diagnoses, never prescribes and never changes a medicine.</li>
            <li>A doctor or assistant approves every AI suggestion that matters.</li>
            <li>Emergency words stop booking, follow-up and questions and show the 999 message.</li>
            <li>Every patient in this demo is invented; phone numbers are masked.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

const ROLE_RIGHTS = [
  ["patient", "Own serials, waitlist, report lane, follow-up answers, own AI memory"],
  ["assistant", "Tonight's queue, waitlist offers, report lane, intake summary approval"],
  ["doctor", "Current patient summary, follow-up list, follow-up replies"],
  ["admin", "Approvals, users, AI agents, prompts, knowledge base, automations, settings, logs"],
] as const;

export function Users({ ctx }: { ctx: Ctx }) {
  const { run, busy } = useAct();
  return (
    <div className="space-y-5">
      <Panel title="Users and roles">
        <ul className="space-y-3">
          {ctx.core.users.map((u) => (
            <li key={u.id} className="rounded-2xl border border-border p-3">
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-2 font-semibold">
                    {u.name} <Chip tone={u.status === "active" ? "teal" : "coral"}>{u.status}</Chip>
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {u.phone_masked} · {u.works_at} · last active {when(u.last_active_min)}
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={u.role} onValueChange={(role) => void run("role", () => setUserRole(ctx, u, role), `${u.name} is now ${role}`)}>
                    <SelectTrigger aria-label={`Role of ${u.name}`} className="h-10 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_RIGHTS.map(([role]) => (
                        <SelectItem key={role} value={role}>
                          {role}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button variant="outline" className="h-10" disabled={busy != null || u.status === "pending"} onClick={() => void run("status", () => setUserStatus(ctx, u, u.status === "active" ? "suspended" : "active"), u.status === "active" ? `${u.name} suspended` : `${u.name} reactivated`)}>
                    {u.status === "active" ? "Suspend" : u.status === "pending" ? "Awaiting approval" : "Reactivate"}
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-sm text-muted-foreground">In this demo these role labels are records only: every visitor can open every role from the switcher at the top.</p>
      </Panel>
      <Panel title="What each role can do">
        <dl className="grid gap-3 sm:grid-cols-2">
          {ROLE_RIGHTS.map(([role, rights]) => (
            <div key={role} className="rounded-2xl bg-muted/60 p-3">
              <dt className="font-semibold capitalize">{role}</dt>
              <dd className="text-sm text-muted-foreground">{rights}</dd>
            </div>
          ))}
        </dl>
      </Panel>
    </div>
  );
}

export function Approvals({ ctx }: { ctx: Ctx }) {
  const { core } = ctx;
  const { run, busy } = useAct();
  return (
    <div className="space-y-5">
      <Panel title="Chambers">
        <ul className="grid gap-3 lg:grid-cols-2">
          {core.chambers.map((c) => (
            <li key={c.id} className={`rounded-2xl border p-4 ${c.status === "pending" ? "border-coral bg-coral-soft/50" : "border-border"}`}>
              <p className="flex flex-wrap items-center gap-2 text-lg font-semibold">
                {c.name} <Chip tone={c.status === "approved" ? "teal" : "coral"}>{c.status}</Chip>
              </p>
              <p className="text-sm text-muted-foreground">
                {c.address} · {c.phone_masked} · applied {when(c.applied_min)}
              </p>
              <p className="mt-1 text-sm">Doctors: {core.doctors.filter((d) => d.chamber_id === c.id).map((d) => `${d.name} (${d.degree})`).join(", ")}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button disabled={busy != null || c.status === "approved"} onClick={() => void run("approve", () => decideChamber(ctx, c, "approved"), `${c.name} approved. Patients can now book there.`)}>
                  Approve
                </Button>
                <Button variant="outline" disabled={busy != null || c.status === "rejected"} onClick={() => void run("reject", () => decideChamber(ctx, c, "rejected"), `${c.name} rejected`)}>
                  {c.status === "approved" ? "Withdraw approval" : "Reject"}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
      <Panel title="How approval works">
        <p className="text-muted-foreground">A chamber cannot take serials until an admin approves it. Approving Rupatali Health Point lets patients book Dr. Nusrat Jahan from the patient screen straight away. AI suggestions are not approved here: the chamber assistant approves intake summaries and report warnings, and the doctor approves follow-up summaries.</p>
      </Panel>
    </div>
  );
}

export function Agents({ ctx }: { ctx: Ctx }) {
  const { run, busy } = useAct();
  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {ctx.core.agents.map((a) => (
        <li key={a.id} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
            <div className="min-w-0">
              <h3 className="flex flex-wrap items-center gap-2 text-xl font-bold text-primary-deep">
                <Bot className="size-5 text-primary" /> {a.name}
              </h3>
              <p className="mt-0.5 flex flex-wrap gap-1.5">
                <Chip tone="teal">{a.kind === "coordinator" ? "Coordinator" : "Sub-agent"}</Chip>
                <Chip>{a.uses_live_ai ? "Live AI, rules as fallback" : "Built-in rules"}</Chip>
              </p>
            </div>
            <label className="flex shrink-0 items-center gap-2 text-sm font-semibold">
              {a.enabled ? "On" : "Off"}
              <Switch checked={a.enabled} disabled={busy != null} aria-label={`Switch ${a.name} on or off`} onCheckedChange={(on) => void run("agent", () => toggleAgent(ctx, a, on), `${a.name} switched ${on ? "on" : "off"}`)} />
            </label>
          </div>
          <p className="mt-3">{a.purpose}</p>
          <dl className="mt-3 space-y-1.5 text-sm">
            {(
              [
                ["Role", a.role_text],
                ["Inputs", a.inputs],
                ["Outputs", a.outputs],
                ["Limits", a.limits],
                ["Must ask a human", a.human_point],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
                <dt className="font-semibold">{k}</dt>
                <dd className="text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-sm text-muted-foreground">Last activity: {when(a.last_activity_min)}</p>
        </li>
      ))}
    </ul>
  );
}

function PromptEditor({ ctx, agent }: { ctx: Ctx; agent: Tables<"ai_agents"> }) {
  const { run, busy } = useAct();
  const [text, setText] = useState(agent.prompt);
  const changed = text.trim() !== agent.prompt.trim();
  return (
    <li className="rounded-3xl border border-border bg-card p-5 shadow-soft">
      <Label htmlFor={`prompt-${agent.id}`} className="text-lg font-bold text-primary-deep">
        {agent.name}
      </Label>
      <Textarea id={`prompt-${agent.id}`} value={text} onChange={(e) => setText(e.target.value)} rows={6} className="mt-2 text-base" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button disabled={!changed || text.trim().length < 20 || busy != null} onClick={() => void run("prompt", () => savePrompt(ctx, agent, text.trim()), `Prompt saved for ${agent.name}`)}>
          <Save /> Save prompt
        </Button>
        <Button variant="outline" disabled={!changed} onClick={() => setText(agent.prompt)}>
          Undo changes
        </Button>
      </div>
    </li>
  );
}

export function Prompts({ ctx }: { ctx: Ctx }) {
  return (
    <div className="space-y-5">
      <Panel title="Fixed safety rules">
        <p className="text-muted-foreground">These rules are added to every prompt on the server and cannot be edited here:</p>
        <p className="mt-2 rounded-2xl bg-coral-soft p-3 font-medium text-coral-foreground">{SAFETY_RULES_TEXT}</p>
      </Panel>
      <ul className="grid gap-4 lg:grid-cols-2">
        {ctx.core.agents.map((a) => (
          <PromptEditor key={a.id} ctx={ctx} agent={a} />
        ))}
      </ul>
    </div>
  );
}

const DECISION_PAGE = 8;

export function Decisions({ ctx }: { ctx: Ctx }) {
  const [status, setStatus] = useState("all");
  const [agent, setAgent] = useState("all");
  const [page, setPage] = useState(1);
  const list = useQuery({
    queryKey: ["ai-decisions", status, agent, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let q = supabase.from("ai_decisions").select("*", { count: "exact" });
      if (status !== "all") q = q.eq("status", status);
      if (agent !== "all") q = q.eq("agent_id", agent);
      const res = await q.order("at_min", { ascending: false }).order("id", { ascending: false }).range((page - 1) * DECISION_PAGE, page * DECISION_PAGE - 1);
      if (res.error) throw new Error(res.error.message);
      return { rows: res.data, total: res.count ?? 0 };
    },
  });
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / DECISION_PAGE));
  const agentName = (id: string) => ctx.core.agents.find((a) => a.id === id)?.name ?? id;
  return (
    <Panel title={`AI decision log (${list.data?.total ?? "…"})`}>
      <div className="grid grid-cols-2 gap-2 sm:max-w-md">
        <Select
          value={status}
          onValueChange={(v) => {
            setStatus(v);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by status" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["all", "pending", "approved", "edited", "rejected", "logged"].map((s) => (
              <SelectItem key={s} value={s}>
                {s === "all" ? "Every status" : s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={agent}
          onValueChange={(v) => {
            setAgent(v);
            setPage(1);
          }}
        >
          <SelectTrigger aria-label="Filter by agent" className="h-11 w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Every agent</SelectItem>
            {ctx.core.agents.map((a) => (
              <SelectItem key={a.id} value={a.id}>
                {a.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="mt-4">
        {list.isLoading ? <p className="text-muted-foreground">Loading decisions…</p> : null}
        {list.isError ? <p role="alert" className="text-coral-foreground">The decision log could not be loaded.</p> : null}
        {list.data && list.data.rows.length === 0 ? <EmptyState>No decision matches these filters.</EmptyState> : null}
        <ul className="space-y-3">
          {(list.data?.rows ?? []).map((d) => (
            <li key={d.id} className="rounded-2xl border border-border p-4">
              <p className="flex flex-wrap items-center gap-2 font-semibold">
                {d.subject}
                <Chip tone={d.status === "pending" || d.status === "rejected" ? "coral" : "teal"}>{d.status}</Chip>
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <AiLabel source={d.source} /> {agentName(d.agent_id)} · {when(d.at_min)} · confidence {pct(Number(d.confidence))}
              </p>
              <dl className="mt-3 grid gap-2 text-sm md:grid-cols-2">
                <div className="rounded-xl bg-muted/60 p-3">
                  <dt className="font-semibold">Input</dt>
                  <dd className="text-muted-foreground">{d.input}</dd>
                </div>
                <div className="rounded-xl bg-secondary/60 p-3">
                  <dt className="font-semibold">Output</dt>
                  <dd className="text-muted-foreground">{d.output}</dd>
                </div>
              </dl>
              <p className="mt-2 text-sm">
                <span className="font-semibold">Why:</span> <span className="text-muted-foreground">{d.reason}</span>
              </p>
              <p className="mt-1 text-sm">
                <span className="font-semibold">{d.status === "logged" ? "Logged by:" : d.status === "pending" ? "Waiting for:" : "Decided by:"}</span>{" "}
                <span className="text-muted-foreground">{d.decided_by ?? (d.agent_id === "followup" ? "the doctor" : "the chamber assistant")}</span>
              </p>
            </li>
          ))}
        </ul>
        <Pager page={page} pages={pages} onPage={setPage} />
      </div>
    </Panel>
  );
}

type DocDraft = { id: string | null; title: string; title_bn: string; body: string; tags: string };

export function Knowledge({ ctx }: { ctx: Ctx }) {
  const { run, busy } = useAct();
  const [draft, setDraft] = useState<DocDraft | null>(null);
  const docs = useQuery({
    queryKey: ["kb-docs-all"],
    queryFn: async () => {
      const res = await supabase.from("kb_docs").select("*").order("id");
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
  });
  const field = (key: keyof Omit<DocDraft, "id">, value: string) => setDraft((d) => (d ? { ...d, [key]: value } : d));
  return (
    <div className="space-y-5">
      <Panel
        title={`Knowledge base (${docs.data?.length ?? "…"} documents)`}
        action={
          <Button onClick={() => setDraft({ id: null, title: "", title_bn: "", body: "", tags: "" })}>
            <Plus /> Add document
          </Button>
        }
      >
        <p className="mb-4 text-muted-foreground">The Knowledge Agent answers only from published documents and names the one it used. Search tags hold the Bangla and Banglish words patients type.</p>
        {draft ? (
          <form
            className="mb-5 space-y-3 rounded-2xl border-2 border-primary/40 bg-secondary/40 p-4"
            onSubmit={(e) => {
              e.preventDefault();
              void run("kb-save", () => saveKbDoc(ctx, draft), "Document saved").then((ok) => {
                if (ok) setDraft(null);
              });
            }}
          >
            <h3 className="text-lg font-bold text-primary-deep">{draft.id ? "Edit document" : "New document"}</h3>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="kb-title">Title (English)</Label>
                <Input id="kb-title" value={draft.title} onChange={(e) => field("title", e.target.value)} className="mt-1 h-11 bg-card" required />
              </div>
              <div>
                <Label htmlFor="kb-title-bn">Title (Bangla)</Label>
                <Input id="kb-title-bn" value={draft.title_bn} onChange={(e) => field("title_bn", e.target.value)} className="mt-1 h-11 bg-card" required />
              </div>
            </div>
            <div>
              <Label htmlFor="kb-body">Text</Label>
              <Textarea id="kb-body" value={draft.body} onChange={(e) => field("body", e.target.value)} rows={5} className="mt-1 bg-card text-base" required />
            </div>
            <div>
              <Label htmlFor="kb-tags">Search tags (English, Bangla and Banglish words)</Label>
              <Input id="kb-tags" value={draft.tags} onChange={(e) => field("tags", e.target.value)} className="mt-1 h-11 bg-card" />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button type="submit" disabled={busy != null || draft.title.trim().length < 3 || draft.body.trim().length < 20}>
                <Save /> Save document
              </Button>
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                Cancel
              </Button>
            </div>
          </form>
        ) : null}
        {docs.isLoading ? <p className="text-muted-foreground">Loading documents…</p> : null}
        {docs.isError ? <p role="alert" className="text-coral-foreground">Documents could not be loaded.</p> : null}
        {docs.data && docs.data.length === 0 ? <EmptyState>No documents yet. Add the first one.</EmptyState> : null}
        <ul className="grid gap-3 lg:grid-cols-2">
          {(docs.data ?? []).map((d) => (
            <li key={d.id} className="rounded-2xl border border-border p-4">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                <div className="min-w-0">
                  <p className="font-semibold">{d.title}</p>
                  <p className="text-sm text-muted-foreground">{d.title_bn}</p>
                </div>
                <label className="flex shrink-0 items-center gap-2 text-sm font-semibold">
                  {d.enabled ? "Published" : "Hidden"}
                  <Switch checked={d.enabled} disabled={busy != null} aria-label={`Publish ${d.title}`} onCheckedChange={(on) => void run("kb-toggle", () => toggleKbDoc(ctx, d, on))} />
                </label>
              </div>
              <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">{d.body}</p>
              <p className="mt-2 text-xs text-muted-foreground">Updated {when(d.updated_min)}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button variant="outline" onClick={() => setDraft({ id: d.id, title: d.title, title_bn: d.title_bn, body: d.body, tags: d.tags })}>
                  Edit
                </Button>
                <Button variant="outline" disabled={busy != null} onClick={() => void run("kb-delete", () => deleteKbDoc(ctx, d), "Document deleted")}>
                  <Trash2 /> Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

export function Automations({ ctx }: { ctx: Ctx }) {
  const { run, busy } = useAct();
  const runs = useQuery({
    queryKey: ["automation-runs"],
    queryFn: async () => {
      const res = await supabase.from("automation_runs").select("*").order("at_min", { ascending: false }).order("id", { ascending: false }).limit(200);
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
  });
  return (
    <div className="space-y-5">
      <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
        Messages are sent through a simulated SMS service. <SandboxBadge />
      </p>
      <ul className="grid gap-4 lg:grid-cols-2">
        {ctx.core.automations.map((a) => {
          const history = (runs.data ?? []).filter((r) => r.automation_id === a.id);
          return (
            <li key={a.id} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                <h3 className="min-w-0 text-lg font-bold text-primary-deep">{a.name}</h3>
                <label className="flex shrink-0 items-center gap-2 text-sm font-semibold">
                  {a.enabled ? "On" : "Off"}
                  <Switch checked={a.enabled} disabled={busy != null} aria-label={`Switch “${a.name}” on or off`} onCheckedChange={(on) => void run("auto", () => toggleAutomation(ctx, a, on), `Rule switched ${on ? "on" : "off"}`)} />
                </label>
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="rounded-xl bg-secondary/60 p-3">
                  <dt className="font-semibold">When this happens</dt>
                  <dd className="text-muted-foreground">{a.trigger_text}</dd>
                </div>
                <div className="rounded-xl bg-muted/60 p-3">
                  <dt className="font-semibold">Do this</dt>
                  <dd className="text-muted-foreground">{a.action_text}</dd>
                </div>
              </dl>
              <Button className="mt-3 w-full" variant="outline" disabled={busy != null} onClick={() => void run("auto-test", () => testAutomation(ctx, a), "Test run finished: 1 Sandbox SMS queued")}>
                <FlaskConical /> Test
              </Button>
              <h4 className="mt-4 text-sm font-semibold">Run history ({history.length})</h4>
              {runs.isLoading ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
              {!runs.isLoading && history.length === 0 ? <p className="text-sm text-muted-foreground">This rule has not run yet.</p> : null}
              <ul className="mt-1 space-y-1 text-sm">
                {history.slice(0, 4).map((r) => (
                  <li key={r.id} className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-2">
                    <span className="text-muted-foreground">{when(r.at_min)}</span>
                    <span>
                      {r.mode === "test" ? <Chip>Test</Chip> : <Chip tone="teal">Live</Chip>} {r.detail}
                    </span>
                  </li>
                ))}
              </ul>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function Settings({ ctx }: { ctx: Ctx }) {
  const s = ctx.core.state;
  const { run, busy } = useAct();
  const [form, setForm] = useState({
    country: s.country,
    default_language: s.default_language,
    currency: s.currency,
    timezone: s.timezone,
    followup_days: s.followup_days,
    report_visit_min: s.report_visit_min,
    warn_slack_min: s.warn_slack_min,
  });
  const text = (key: "country" | "currency" | "timezone", label: string) => (
    <div>
      <Label htmlFor={`set-${key}`}>{label}</Label>
      <Input id={`set-${key}`} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="mt-1 h-11" />
    </div>
  );
  const number = (key: "followup_days" | "report_visit_min" | "warn_slack_min", label: string, min: number, max: number) => (
    <div>
      <Label htmlFor={`set-${key}`}>{label}</Label>
      <Input id={`set-${key}`} type="number" min={min} max={max} value={form[key]} onChange={(e) => setForm({ ...form, [key]: Math.min(max, Math.max(min, Number(e.target.value) || min)) })} className="mt-1 h-11" />
    </div>
  );
  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <Panel title="Country, language and currency">
        <div className="space-y-3">
          {text("country", "Country")}
          <div>
            <Label htmlFor="set-lang">Default language for patients</Label>
            <Select value={form.default_language} onValueChange={(v) => setForm({ ...form, default_language: v })}>
              <SelectTrigger id="set-lang" className="mt-1 h-11 w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="bn">Bangla</SelectItem>
                <SelectItem value="en">English</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {text("currency", "Currency code")}
          {text("timezone", "Time zone")}
        </div>
      </Panel>
      <Panel title="Queue and follow-up rules">
        <div className="space-y-3">
          {number("followup_days", "Days after a visit before the follow-up questions", 1, 30)}
          {number("report_visit_min", "Minutes for one report visit", 1, 15)}
          {number("warn_slack_min", "Warn when the report lane ends within this many minutes of the doctor leaving", 5, 60)}
          <p className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">
            SMS, payments and maps run in simulation only. <SandboxBadge />
          </p>
        </div>
      </Panel>
      <div className="lg:col-span-2">
        <Button size="xl" disabled={busy != null} onClick={() => void run("settings", () => saveSettings(ctx, form), "Settings saved")}>
          <Save /> Save settings
        </Button>
      </div>
    </div>
  );
}

export function Activity() {
  return (
    <Panel title="Activity log">
      <ActivityLog />
    </Panel>
  );
}
