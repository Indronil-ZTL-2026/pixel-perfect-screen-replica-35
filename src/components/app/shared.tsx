import { Check, Pencil, Siren, Sparkles, X } from "lucide-react";
import { useState, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/lib/i18n";
import { EMERGENCY_MESSAGE, EMERGENCY_MESSAGE_BN } from "@/lib/safety";

export function EmergencyBanner() {
  const { t } = useI18n();
  return (
    <div role="alert" className="rounded-2xl border-2 border-coral bg-coral-soft p-4 text-coral-foreground">
      <p className="flex items-start gap-3 text-lg font-bold">
        <Siren className="mt-0.5 size-7 shrink-0" />
        <span>{t(EMERGENCY_MESSAGE, EMERGENCY_MESSAGE_BN)}</span>
      </p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Button asChild size="xl" variant="coral">
          <a href="tel:999">{t("Call 999", "৯৯৯-এ কল করুন")}</a>
        </Button>
        <p className="self-center text-sm">{t("Nearest government hospital in Barishal: Sher-e-Bangla Medical College Hospital.", "বরিশালে কাছের সরকারি হাসপাতাল: শের-ই-বাংলা মেডিকেল কলেজ হাসপাতাল।")}</p>
      </div>
    </div>
  );
}

export function SandboxBadge() {
  return <span className="rounded-md border border-dashed border-coral-foreground/50 bg-coral-soft px-1.5 py-0.5 text-xs font-bold uppercase tracking-wide text-coral-foreground">Sandbox</span>;
}

export function Chip({ tone = "muted", children }: { tone?: "muted" | "teal" | "coral" | "solid"; children: ReactNode }) {
  const tones = {
    muted: "bg-muted text-muted-foreground",
    teal: "bg-secondary text-secondary-foreground",
    coral: "bg-coral-soft text-coral-foreground",
    solid: "bg-primary text-primary-foreground",
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${tones[tone]}`}>{children}</span>;
}

export function Panel({ title, icon, action, children, tone = "card", id }: { title?: ReactNode; icon?: ReactNode; action?: ReactNode; children: ReactNode; tone?: "card" | "alert"; id?: string }) {
  return (
    <section id={id} className={`scroll-mt-28 rounded-3xl border p-4 shadow-soft sm:p-6 ${tone === "alert" ? "border-coral bg-coral-soft/60" : "border-border bg-card"}`}>
      {title ? (
        <div className="mb-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="flex min-w-0 items-center gap-2 text-xl font-bold text-primary-deep">
            {icon ? <span className="shrink-0 text-primary">{icon}</span> : null}
            <span className="min-w-0">{title}</span>
          </h2>
          {action ? <div className="shrink-0">{action}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export type SummaryStatus = "pending" | "approved" | "edited" | "rejected" | "none";

export function AiLabel({ source }: { source: string | null }) {
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5">
      <span className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-primary-foreground">
        <Sparkles className="size-3" /> AI suggestion
      </span>
      {source === "demo_logic" ? <span className="rounded-full border border-primary/40 px-2 py-0.5 text-xs font-semibold text-primary">Demo logic</span> : null}
    </span>
  );
}

/** Every AI result: a label, a one-sentence reason, and Approve / Edit / Reject for the person who decides. */
export function AiSuggestion({
  agent,
  text,
  reason,
  source,
  status,
  canDecide,
  busy,
  onDecide,
}: {
  agent: string;
  text: string;
  reason: string;
  source: string | null;
  status: SummaryStatus;
  canDecide: boolean;
  busy?: boolean;
  onDecide?: (status: "approved" | "edited" | "rejected", text: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(text);
  const decided = status === "approved" || status === "edited" || status === "rejected";
  return (
    <div className="rounded-2xl border border-primary/25 bg-secondary/50 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <AiLabel source={source} />
        <span className="text-xs font-medium text-muted-foreground">{agent}</span>
        {decided ? <Chip tone={status === "rejected" ? "coral" : "teal"}>{status === "approved" ? "Approved" : status === "edited" ? "Edited and approved" : "Rejected"}</Chip> : null}
        {status === "pending" && !canDecide ? <Chip tone="coral">Waiting for a person to check</Chip> : null}
      </div>
      {editing ? (
        <div className="mt-3">
          <label className="sr-only" htmlFor={`edit-${agent}`}>
            Edit the suggestion
          </label>
          <Textarea id={`edit-${agent}`} value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} className="bg-card text-base" />
        </div>
      ) : (
        <p className={`mt-2 text-base ${status === "rejected" ? "text-muted-foreground line-through" : "text-foreground"}`}>{text}</p>
      )}
      <p className="mt-1.5 text-sm text-muted-foreground">
        <span className="font-semibold">Why: </span>
        {reason}
      </p>
      {canDecide && status === "pending" && onDecide ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {editing ? (
            <>
              <Button
                disabled={busy || draft.trim().length === 0}
                onClick={() => {
                  onDecide("edited", draft.trim());
                  setEditing(false);
                }}
              >
                <Check /> Save and approve
              </Button>
              <Button variant="outline" onClick={() => setEditing(false)}>
                Cancel edit
              </Button>
            </>
          ) : (
            <>
              <Button disabled={busy} onClick={() => onDecide("approved", text)}>
                <Check /> Approve
              </Button>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setDraft(text);
                  setEditing(true);
                }}
              >
                <Pencil /> Edit
              </Button>
              <Button variant="outline" disabled={busy} onClick={() => onDecide("rejected", text)}>
                <X /> Reject
              </Button>
            </>
          )}
        </div>
      ) : null}
    </div>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return <p className="rounded-2xl border border-dashed border-border bg-muted/50 p-5 text-center text-muted-foreground">{children}</p>;
}

export function Pager({ page, pages, onPage }: { page: number; pages: number; onPage: (page: number) => void }) {
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
      <Button variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </Button>
      <span className="text-sm text-muted-foreground">
        Page {page} of {pages}
      </span>
      <Button variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next page
      </Button>
    </nav>
  );
}

/** Waits for the live AI service, but stops showing "loading" after a while so the demo never hangs. The call itself is left to finish. */
export async function orSlowFallback<T>(call: Promise<T>, ms = 25000): Promise<T | null> {
  let timer: number | undefined;
  const slow = new Promise<null>((resolve) => {
    timer = window.setTimeout(() => resolve(null), ms);
  });
  try {
    return await Promise.race([call.catch(() => null), slow]);
  } finally {
    window.clearTimeout(timer);
  }
}
