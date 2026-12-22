import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Search } from "lucide-react";
import { useState } from "react";

import { Chip, EmptyState, Pager } from "@/components/app/shared";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { when } from "@/lib/format";

const PAGE = 10;

/** Searchable, paged list of every recorded action in this visitor's demo copy. */
export function ActivityLog() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const term = search.trim().replace(/[%,()]/g, " ");
  const log = useQuery({
    queryKey: ["audit-log", term, page],
    placeholderData: keepPreviousData,
    queryFn: async () => {
      let q = supabase.from("audit_log").select("*", { count: "exact" });
      if (term) q = q.or(`actor.ilike.%${term}%,action.ilike.%${term}%,detail.ilike.%${term}%,area.ilike.%${term}%,role.ilike.%${term}%`);
      const res = await q.order("at_min", { ascending: false }).order("id", { ascending: false }).range((page - 1) * PAGE, page * PAGE - 1);
      if (res.error) throw new Error(res.error.message);
      return { rows: res.data, total: res.count ?? 0 };
    },
  });
  const pages = Math.max(1, Math.ceil((log.data?.total ?? 0) / PAGE));
  return (
    <div>
      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
        <div>
          <Label htmlFor="log-search">Search the log</Label>
          <div className="relative mt-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="log-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Name, role, action or detail, for example “no-show”"
              className="h-12 pl-9 text-base"
            />
          </div>
        </div>
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {log.data ? `${log.data.total} ${log.data.total === 1 ? "entry" : "entries"}` : ""}
        </p>
      </div>
      <div className="mt-4">
        {log.isLoading ? <p className="text-muted-foreground">Loading the log…</p> : null}
        {log.isError ? <p role="alert" className="text-coral-foreground">The log could not be loaded. Open the demo first, then try again.</p> : null}
        {log.data && log.data.rows.length === 0 ? <EmptyState>No log entry matches this search.</EmptyState> : null}
        <ul className="divide-y divide-border rounded-2xl border border-border bg-card">
          {(log.data?.rows ?? []).map((row) => (
            <li key={row.id} className="grid gap-1 p-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
              <p className="text-sm text-muted-foreground">{when(row.at_min)}</p>
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-2 font-semibold">
                  {row.action} <Chip tone="teal">{row.role}</Chip> <Chip>{row.area}</Chip>
                </p>
                <p className="text-sm text-muted-foreground">
                  {row.actor}
                  {row.detail ? ` · ${row.detail}` : ""}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <Pager page={page} pages={pages} onPage={setPage} />
      </div>
    </div>
  );
}
