import { createFileRoute, Link } from "@tanstack/react-router";
import { Activity as ActivityIcon, BookOpen, Bot, CheckSquare, LayoutDashboard, ListChecks, ScrollText, Settings as SettingsIcon, Users as UsersIcon, Workflow } from "lucide-react";

import { Activity, Agents, Approvals, Automations, Decisions, Knowledge, Overview, Prompts, Settings, Users } from "@/components/admin/sections";
import { DemoBar, ErrorScreen, LoadingScreen } from "@/components/app/DemoBar";
import { useCore, useDemoSync, useNowMin } from "@/lib/demo";

const SECTIONS = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "users", label: "Users and roles", icon: UsersIcon },
  { id: "approvals", label: "Approvals", icon: CheckSquare },
  { id: "agents", label: "AI agents", icon: Bot },
  { id: "prompts", label: "Prompt library", icon: ScrollText },
  { id: "decisions", label: "AI decision log", icon: ListChecks },
  { id: "knowledge", label: "Knowledge base", icon: BookOpen },
  { id: "automations", label: "Automations", icon: Workflow },
  { id: "settings", label: "System settings", icon: SettingsIcon },
  { id: "activity", label: "Activity log", icon: ActivityIcon },
] as const;

type SectionId = (typeof SECTIONS)[number]["id"];

export const Route = createFileRoute("/admin")({
  validateSearch: (search: Record<string, unknown>): { section?: SectionId } => {
    const found = SECTIONS.find((s) => s.id === search["section"]);
    return found ? { section: found.id } : {};
  },
  head: () => ({
    meta: [
      { title: "Niramoy admin — approvals, AI agents, knowledge base and logs" },
      { name: "description", content: "The platform admin area of the Niramoy demo: approve chambers, switch AI agents on or off, edit prompts, read the AI decision log and manage automations." },
      { property: "og:title", content: "Niramoy admin" },
      { property: "og:description", content: "Approvals, AI agents, prompt library, decision log, knowledge base, automations and settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const section = Route.useSearch().section ?? "overview";
  const core = useCore();
  const now = useNowMin(core.data?.state.clock_started_at);
  useDemoSync();
  const ctx = core.data ? { core: core.data, now } : null;
  const title = SECTIONS.find((s) => s.id === section)?.label ?? "Overview";

  return (
    <div className="min-h-screen bg-secondary/30">
      <DemoBar role="admin" nowMin={core.data ? now : null} showLang={false} />
      <div className="mx-auto grid max-w-6xl gap-5 px-4 py-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <nav aria-label="Admin sections" className="lg:sticky lg:top-36 lg:self-start">
          <ul className="flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1.5 lg:flex-col lg:overflow-visible lg:p-2">
            {SECTIONS.map((s) => {
              const active = s.id === section;
              return (
                <li key={s.id} className="shrink-0">
                  <Link
                    to="/admin"
                    search={{ section: s.id }}
                    aria-current={active ? "page" : undefined}
                    className={`flex items-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-secondary hover:text-foreground"}`}
                  >
                    <s.icon className="size-4 shrink-0" /> {s.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <main className="min-w-0">
          <h1 className="mb-1 text-3xl font-bold text-primary-deep">{title}</h1>
          <p className="mb-5 text-muted-foreground">Tanvir Ahmed, platform admin</p>
          {core.isLoading ? <LoadingScreen label="Loading the admin area…" /> : null}
          {core.isError && !core.data ? <ErrorScreen message={core.error.message} onRetry={() => void core.refetch()} /> : null}
          {ctx ? (
            <>
              {section === "overview" ? <Overview ctx={ctx} /> : null}
              {section === "users" ? <Users ctx={ctx} /> : null}
              {section === "approvals" ? <Approvals ctx={ctx} /> : null}
              {section === "agents" ? <Agents ctx={ctx} /> : null}
              {section === "prompts" ? <Prompts ctx={ctx} /> : null}
              {section === "decisions" ? <Decisions ctx={ctx} /> : null}
              {section === "knowledge" ? <Knowledge ctx={ctx} /> : null}
              {section === "automations" ? <Automations ctx={ctx} /> : null}
              {section === "settings" ? <Settings ctx={ctx} /> : null}
              {section === "activity" ? <Activity /> : null}
            </>
          ) : null}
        </main>
      </div>
    </div>
  );
}
