import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, CircleAlert, CircleDashed, Download, Loader2, Play, Printer } from "lucide-react";
import { useState } from "react";

import { ActivityLog } from "@/components/admin/ActivityLog";
import { PageShell, Section } from "@/components/site/SiteChrome";
import { Button } from "@/components/ui/button";
import { logAction } from "@/lib/actions";
import { runAudit, type AuditReport } from "@/lib/audit";
import { ensureDemo, nowMinFrom } from "@/lib/demo";

export const Route = createFileRoute("/audit")({
  head: () => ({
    meta: [
      { title: "Niramoy audit — run the readiness report" },
      { name: "description", content: "Run one audit of the Niramoy demo across security, privacy, compliance, governance, responsible AI, data sovereignty, operations and risk, with evidence and honest gaps." },
      { property: "og:title", content: "Niramoy audit" },
      { property: "og:description", content: "One report, eight areas, live checks against this app, and a searchable log of actions." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuditPage,
});

const STATUS = {
  pass: { label: "Pass", cls: "bg-secondary text-primary-deep", icon: CheckCircle2 },
  partial: { label: "Partial", cls: "bg-coral-soft text-coral-foreground", icon: CircleDashed },
  gap: { label: "Gap", cls: "bg-coral text-primary-deep", icon: CircleAlert },
} as const;

function AuditPage() {
  const client = useQueryClient();
  const [report, setReport] = useState<AuditReport | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = useQuery({ queryKey: ["demo-ready"], queryFn: ensureDemo, staleTime: Infinity, retry: 1 });

  const run = async () => {
    setRunning(true);
    setError(null);
    try {
      const result = await runAudit();
      setReport(result.report);
      await logAction({ core: result.core, now: nowMinFrom(result.core.state.clock_started_at) }, "admin", "audit", "Ran readiness audit", `${result.report.passed} of ${result.report.total} checks passed`);
      await client.invalidateQueries({ queryKey: ["audit-log"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "The audit could not run.");
    } finally {
      setRunning(false);
    }
  };

  const exportReport = () => {
    if (!report) return;
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "niramoy-audit-report.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <PageShell eyebrow="Audit" title="Run the readiness audit" intro="One report across eight areas. “Checked live” items are tested against this app and your own copy of the data at the moment you press the button. “Reviewed” items describe what is built or missing. Gaps are reported as gaps.">
      <Section title="Audit report">
        <div className="no-print grid gap-3 sm:grid-cols-3 sm:max-w-2xl">
          <Button size="xl" onClick={() => void run()} disabled={running}>
            {running ? <Loader2 className="animate-spin" /> : <Play />} {report ? "Run audit again" : "Run audit"}
          </Button>
          <Button size="xl" variant="outline" disabled={!report} onClick={() => window.print()}>
            <Printer /> Print
          </Button>
          <Button size="xl" variant="outline" disabled={!report} onClick={exportReport}>
            <Download /> Export
          </Button>
        </div>
        {error ? (
          <p role="alert" className="mt-4 rounded-2xl bg-coral-soft p-4 font-medium text-coral-foreground">
            {error}
          </p>
        ) : null}
        {!report && !running && !error ? <p className="mt-6 rounded-2xl border border-dashed border-border bg-muted/50 p-6 text-center text-muted-foreground">No report yet. Press “Run audit” to check this app now.</p> : null}
        {running ? (
          <p className="mt-6 text-muted-foreground" role="status">
            Running the checks…
          </p>
        ) : null}
        {report ? (
          <div className="mt-6 space-y-5" aria-live="polite">
            <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center rounded-3xl bg-hero p-6 text-primary-foreground shadow-lift">
              <p className="font-display text-5xl font-bold" data-testid="audit-score">
                {report.passed} / {report.total}
              </p>
              <div>
                <p className="text-xl font-semibold">individual checks passed</p>
                <p className="text-primary-foreground/80">
                  {report.total - report.passed} gaps remain · run on {report.ranAt}
                </p>
              </div>
            </div>
            <ul className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {report.areas.map((a) => {
                const s = STATUS[a.status];
                return (
                  <li key={a.id}>
                    <a href={`#${a.id}`} className={`flex items-center justify-between gap-2 rounded-2xl p-3 font-semibold ${s.cls}`}>
                      <span className="min-w-0 truncate">{a.title}</span>
                      <span className="flex shrink-0 items-center gap-1 text-sm">
                        <s.icon className="size-4" /> {s.label}
                      </span>
                    </a>
                  </li>
                );
              })}
            </ul>
            {report.areas.map((a) => {
              const s = STATUS[a.status];
              const passed = a.checks.filter((c) => c.status === "pass").length;
              return (
                <section key={a.id} id={a.id} className="scroll-mt-24 rounded-3xl border border-border bg-card p-5 shadow-soft break-inside-avoid">
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                    <h3 className="text-xl font-bold text-primary-deep">
                      {a.title}{" "}
                      <span className="text-base font-normal text-muted-foreground">
                        · {passed} of {a.checks.length} passed
                      </span>
                    </h3>
                    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-bold ${s.cls}`}>
                      <s.icon className="size-4" /> {s.label}
                    </span>
                  </div>
                  <ul className="mt-4 divide-y divide-border">
                    {a.checks.map((c) => (
                      <li key={c.name} className="grid gap-1 py-3 sm:grid-cols-[5.5rem_minmax(0,1fr)] sm:gap-4">
                        <span className={`h-fit w-fit rounded-full px-2.5 py-0.5 text-xs font-bold ${c.status === "pass" ? STATUS.pass.cls : STATUS.gap.cls}`}>{c.status === "pass" ? "Pass" : "Gap"}</span>
                        <div className="min-w-0">
                          <p className="font-semibold">
                            {c.name} <span className="text-xs font-medium text-muted-foreground">· {c.kind}</span>
                          </p>
                          <p className="text-sm text-muted-foreground">Evidence: {c.evidence}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 rounded-2xl bg-muted/60 p-3 text-sm">
                    <span className="font-semibold">Next step:</span> {a.next}
                  </p>
                </section>
              );
            })}
          </div>
        ) : null}
      </Section>

      <div className="no-print">
        <Section title="Log of actions" lead="Every recorded action in your copy of the demo. Search by name, role, action or detail.">
          {ready.isLoading ? <p className="text-muted-foreground">Opening your copy of the demo…</p> : null}
          {ready.isError ? (
            <div role="alert" className="rounded-2xl bg-coral-soft p-4 text-coral-foreground">
              <p>The log could not be opened.</p>
              <Button variant="outline" className="mt-2" onClick={() => void ready.refetch()}>
                Try again
              </Button>
            </div>
          ) : null}
          {ready.isSuccess ? <ActivityLog /> : null}
        </Section>
      </div>
    </PageShell>
  );
}
