import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, BookOpen, Bot, Database, Globe, MessageSquare, Server, UserCheck } from "lucide-react";
import type { ReactNode } from "react";

import { SandboxBadge } from "@/components/app/shared";
import { Cards } from "@/components/site/Deck";
import { Assumption, DataTable, PageShell, Section } from "@/components/site/SiteChrome";

export const Route = createFileRoute("/architecture")({
  head: () => ({
    meta: [
      { title: "Niramoy architecture — system diagram, layers and data flow" },
      { name: "description", content: "How Niramoy is built: browser, app server, database, a Coordinator with specialist AI agents, knowledge base, integrations and human approval, and how it scales." },
      { property: "og:title", content: "Niramoy architecture" },
      { property: "og:description", content: "System diagram, technical layers, the main data flow and the path from one town to a million users." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Architecture,
});

function Box({ icon, title, children, tone = "card" }: { icon: ReactNode; title: string; children: ReactNode; tone?: "card" | "teal" | "coral" }) {
  const tones = { card: "border-border bg-card", teal: "border-primary/40 bg-secondary", coral: "border-coral bg-coral-soft" };
  return (
    <div className={`rounded-2xl border-2 p-4 ${tones[tone]}`}>
      <h3 className="flex items-center gap-2 font-bold text-primary-deep">
        <span className="text-primary">{icon}</span> {title}
      </h3>
      <div className="mt-1.5 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}

function Arrow({ label }: { label: string }) {
  return (
    <p className="flex items-center justify-center gap-2 py-2 text-sm font-semibold text-primary">
      <ArrowDown className="size-5" aria-hidden="true" /> {label}
    </p>
  );
}

function Architecture() {
  return (
    <PageShell eyebrow="Architecture" title="How Niramoy is put together" intro="One web app, one database with per-visitor isolation, and a small team of AI agents that can suggest but never decide. This page describes what is built in this demo and marks what a real launch would add.">
      <Section title="System diagram" lead="Read from top to bottom: a request starts in the browser and always ends with a person's decision.">
        <div className="rounded-3xl border border-border bg-secondary/30 p-4 md:p-6" role="img" aria-label="System diagram: browser, app, database, AI agents and sub-agents, knowledge base, integrations and human approval">
          <div className="grid gap-3 md:grid-cols-3">
            <Box icon={<Globe className="size-5" />} title="Browser: patient">Bangla or English, small phone. Live queue, booking, follow-up, questions.</Box>
            <Box icon={<Globe className="size-5" />} title="Browser: assistant and doctor">Tonight's queue, waitlist, report lane, follow-up list.</Box>
            <Box icon={<Globe className="size-5" />} title="Browser: admin">Approvals, agents, prompts, logs, audit.</Box>
          </div>
          <Arrow label="HTTPS, signed session token" />
          <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
            <Box icon={<Server className="size-5" />} title="App (TanStack Start on an edge runtime)" tone="teal">
              Server-rendered pages and server functions. Reads and writes go to the database as the signed-in visitor. Calls to the AI service happen only here, never in the browser.
            </Box>
            <Box icon={<Database className="size-5" />} title="Database (Postgres)" tone="teal">
              17 tables, every row tagged with its owner. Row-level rules let a visitor touch only their own copy.
            </Box>
          </div>
          <Arrow label="Request handed to the Coordinator" />
          <div className="rounded-2xl border-2 border-primary/40 bg-card p-4">
            <h3 className="flex items-center gap-2 font-bold text-primary-deep">
              <Bot className="size-5 text-primary" /> Coordinator Agent
            </h3>
            <p className="mt-1 text-sm text-muted-foreground">Classifies each request and routes it. Routine routing is logged, not sent for approval.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <Box icon={<Bot className="size-4" />} title="Intake Agent">Live AI. Patient's words to a two-sentence note.</Box>
              <Box icon={<Bot className="size-4" />} title="Queue Agent">Rules. Time range and one-sentence reason.</Box>
              <Box icon={<Bot className="size-4" />} title="Report Agent">Rules. Warns before the doctor leaves.</Box>
              <Box icon={<Bot className="size-4" />} title="Follow-up Agent">Live AI. Summary and ranking of day-7 answers.</Box>
              <Box icon={<Bot className="size-4" />} title="Knowledge Agent">Live AI. Answers from documents only.</Box>
            </div>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2">
            <Box icon={<BookOpen className="size-5" />} title="Knowledge base">10 short documents with English, Bangla and Banglish search tags. Every answer names the document used.</Box>
            <Box icon={<MessageSquare className="size-5" />} title="Integrations">
              <span className="flex flex-wrap items-center gap-2">
                SMS, mobile payment and maps. <SandboxBadge />
              </span>
              The live AI service is real and is reached through the platform's AI gateway.
            </Box>
          </div>
          <Arrow label="Every suggestion that matters" />
          <Box icon={<UserCheck className="size-5" />} title="Human approval" tone="coral">
            The assistant approves, edits or rejects intake summaries and report warnings. The doctor approves follow-up summaries and chooses the reply. Each decision is saved to the AI decision log with who made it.
          </Box>
        </div>
      </Section>

      <Section title="Layers">
        <Cards
          items={[
            { title: "Technical layer", text: "React 19 with TanStack Start and TanStack Router; TypeScript in strict mode; Tailwind CSS design tokens; TanStack Query for data that refreshes every few seconds and across the visitor's open tabs. Queue arithmetic lives in pure functions with unit tests." },
            { title: "Infrastructure layer", text: "The app runs on an edge runtime close to the user. Lovable Cloud provides managed Postgres, anonymous sessions and secret storage. No server keeps state between requests, so more traffic means more copies of the same small function." },
            { title: "AI layer", text: "One language model reached through an AI gateway from server functions. Each call sends the agent's editable prompt plus fixed safety rules and asks for a strict JSON answer. If the call fails or is slow, built-in rules answer instead and the result is labelled “Demo logic”." },
            { title: "Agent layer", text: "A Coordinator and five specialists. Each has a written role, inputs, outputs, limits and a point where it must ask a human, all visible in Admin → AI agents. Each can be switched off; the app then falls back to rules or hides the feature." },
            { title: "Integration layer", text: "SMS, payment and maps are simulated behind one small function each, so a real provider can replace the simulation without touching screens. Messages land in a visible Sandbox outbox." },
            { title: "Safety layer", text: "An emergency word list in English, Bangla and Banglish runs in the browser and again on the server before any AI call. Booking, follow-up and questions all stop and show the 999 message." },
          ]}
        />
      </Section>

      <Section title="Main data flow: a patient books and is seen" lead="The numbered path of one request through the system.">
        <ol className="grid gap-3 md:grid-cols-2">
          {[
            "The patient opens the app. The browser gets an anonymous session and a private copy of the sample data.",
            "She writes her problem in her own words. The emergency check runs first; an emergency stops here with the 999 message.",
            "The app saves a queue entry and the Coordinator routes the text to the Intake Agent. The routing is logged.",
            "The Intake Agent returns a two-sentence summary, a reason and a confidence. It is saved as “pending”.",
            "The assistant sees “AI suggestion” on her row and taps Approve, Edit or Reject. The decision and her name go to the AI decision log.",
            "The assistant taps Next. The Queue Agent recalculates every time range from tonight's average visit, the delay and the no-show rate.",
            "The patient's screen refreshes: “Now serving”, the range and “Leave home at” have moved.",
            "The doctor sees the approved summary when the patient walks in. Seven days later the follow-up questions are sent.",
          ].map((text, i) => (
            <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="From 1 town to 1 million users">
        <DataTable
          caption="Scaling stages"
          head={["Stage", "Load", "What changes"]}
          rows={[
            ["1 town", "Tens of chambers, a few thousand patients", "Nothing. One database, the current tables and indexes. Screens refresh by polling every few seconds."],
            ["1 division", "Hundreds of chambers", "Replace polling with pushed updates per chamber session. Add phone sign-in. Move SMS to a real provider with a queue and retries."],
            ["Whole country", "Thousands of chambers, hundreds of thousands of patients", "Partition queue and log tables by month. Read replicas for dashboards. Cache knowledge answers. Rate-limit AI calls per chamber and batch follow-up summaries overnight."],
            ["1 million users", "Peaks every evening from 6 to 10 PM", "Database connection pooling, a region close to Bangladesh, archived logs in cheap storage, per-country settings rows, and an on-call rota. Queue estimates stay pure arithmetic, so they cost nothing to scale."],
          ]}
        />
        <p className="mt-4">
          <Assumption>The evening peak is about one queue action per chamber every 2 minutes, which a single Postgres instance handles easily for several thousand chambers. This needs a load test before launch.</Assumption>
        </p>
      </Section>
    </PageShell>
  );
}
