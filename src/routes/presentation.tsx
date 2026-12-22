import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback } from "react";

import { Bullets, Cards, Deck, type Slide } from "@/components/site/Deck";
import { Assumption, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/presentation")({
  validateSearch: (search: Record<string, unknown>): { slide?: number } => {
    const n = Number(search["slide"]);
    return Number.isInteger(n) && n >= 1 ? { slide: n } : {};
  },
  head: () => ({
    meta: [
      { title: "Niramoy presentation — the product in 8 slides" },
      { name: "description", content: "Eight slides on Niramoy: the waiting problem in small-town chambers, who uses it, the live queue, how AI helps, market, impact and next steps." },
      { property: "og:title", content: "Niramoy presentation — the product in 8 slides" },
      { property: "og:description", content: "Problem, users, solution, live demo, AI, market, impact and next steps." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Presentation,
});

const SLIDES: Slide[] = [
  {
    kicker: "Problem",
    title: "“Come at 8.” Rahima is seen at 10, and comes back twice.",
    body: (
      <Bullets
        items={[
          "Her own trusted doctor has no free serial for 3 to 4 days.",
          "The time she is given is a guess, so she waits 1 to 2 extra hours on a bench.",
          "Test reports are ready after the doctor has gone home, so a second day is lost.",
          "After 7 days of medicine she cannot afford another trip just to say how she feels.",
          "The chamber assistant runs all of this with a phone and a paper list.",
        ]}
      />
    ),
  },
  {
    kicker: "Users",
    title: "Four people share one evening",
    body: (
      <Cards
        cols={4}
        items={[
          { title: "Patient or family", text: "Often on a cheap phone, may prefer Bangla. Wants to know when to leave home." },
          { title: "Chamber assistant", text: "Runs the queue all evening and answers “when is my turn?” all day." },
          { title: "Doctor", text: "Sees 30 to 35 patients in one evening and needs short, clear summaries." },
          { title: "Platform admin", text: "Approves chambers and watches safety and AI activity." },
        ]}
      />
    ),
  },
  {
    kicker: "Solution",
    title: "Five features, one for each lost moment",
    body: (
      <Cards
        cols={3}
        items={[
          { title: "Live queue", text: "“Now serving 11, you are 15”, a time range and “Leave home at…”. Updates when the assistant taps Next, Late, Skip or No-show." },
          { title: "Smart waitlist", text: "A cancelled serial is offered to a waiting patient with one tap." },
          { title: "Report fast lane", text: "A short same-evening queue for ready reports, with a warning before the doctor leaves." },
          { title: "7-day follow-up", text: "Three questions from home. “Worse” goes to the top. The doctor replies: continue, call me, or come back." },
          { title: "Assistant screen", text: "Queue, waitlist, report lane, doctor status and expected finishing time on one screen." },
          { title: "Bangla and English", text: "The home page and every patient screen switch language with one tap." },
        ]}
      />
    ),
  },
  {
    kicker: "Live demo",
    title: "Try the evening yourself, in one click",
    body: (
      <div>
        <p className="max-w-3xl">The demo starts at 8:00 PM with 32 invented patients in Dr. Farhana Rahman's queue. There is no login. Each visitor gets a private copy of the data and can reset it.</p>
        <div className="mt-6 grid gap-3 sm:max-w-xl sm:grid-cols-2">
          <Button asChild size="xl">
            <Link to="/demo-user">Try as User</Link>
          </Button>
          <Button asChild size="xl" variant="outline">
            <Link to="/demo-admin">Try as Admin</Link>
          </Button>
        </div>
        <ol className="mt-6 list-decimal space-y-1.5 pl-6 text-base text-muted-foreground">
          <li>As the patient, note the time range for serial 15.</li>
          <li>Switch to Assistant and tap “+15 min” under Doctor is late.</li>
          <li>Switch back to Patient: the range and “Leave home at” moved 15 minutes.</li>
        </ol>
      </div>
    ),
  },
  {
    kicker: "How AI helps",
    title: "A Coordinator and four specialist agents, always with a human",
    body: (
      <div>
        <Cards
          items={[
            { title: "Intake Agent", text: "Turns Bangla, Banglish or English into a two-sentence note for the doctor. The assistant approves it." },
            { title: "Queue Agent", text: "Estimates the wait from tonight's average visit, the doctor's delay and no-shows, and gives the reason in one sentence." },
            { title: "Report Agent", text: "Warns when reports are ready but the doctor is leaving soon. The assistant approves the change of order." },
            { title: "Follow-up Agent", text: "Summarises the 7-day answers and puts worrying ones first. The doctor chooses the reply." },
          ]}
        />
        <p className="mt-4 rounded-2xl bg-coral-soft p-4 text-base font-medium text-coral-foreground">AI never diagnoses, never prescribes and never changes a medicine. Emergency words show “Go to the nearest hospital now or call 999” before anything else.</p>
      </div>
    ),
  },
  {
    kicker: "Market",
    title: "Start where the queue hurts most: evening chambers in district towns",
    body: (
      <Bullets
        items={[
          "Bangladesh has 64 districts. Most specialist consultations outside Dhaka happen in private evening chambers in district and upazila towns.",
          <Assumption key="a1">A district town has roughly 50 to 150 active private chambers. This must be counted town by town before any forecast is trusted.</Assumption>,
          <Assumption key="a2">Most patients or a family member can open a web link on a phone; those who cannot are still served by the assistant's screen.</Assumption>,
          "The first market is one town, Barishal, and the chambers within walking distance of its diagnostic centres.",
        ]}
      />
    ),
  },
  {
    kicker: "Impact",
    title: "What we expect to change, and how we will measure it",
    body: (
      <div>
        <Cards
          cols={3}
          items={[
            { title: "Waiting at the chamber", text: "Measure: minutes between arrival and being called, before and after." },
            { title: "Second trips for reports", text: "Measure: share of report patients seen the same evening." },
            { title: "Follow-up reached", text: "Measure: share of patients who answer on day 7, and how fast “worse” gets a reply." },
          ]}
        />
        <p className="mt-4">
          <Assumption>We expect the waiting time at the chamber to fall by about half for patients who use “Leave home at”. No pilot has run yet, so this is a target, not a result.</Assumption>
        </p>
      </div>
    ),
  },
  {
    kicker: "Next steps",
    title: "From demo to one real chamber",
    body: (
      <Bullets
        items={[
          "Pilot with one chamber in Barishal for four weeks, with written consent from the doctor and patients.",
          "Add real phone sign-in by one-time code, and a real SMS provider in place of the Sandbox.",
          "Measure the three impact numbers and publish them, good or bad.",
          "Have a doctor review every agent prompt and the emergency word list in Bangla.",
          "Then: a second town, bKash or Nagad payment for the fee, and a simple voice line for patients without smartphones.",
        ]}
      />
    ),
  },
];

function Presentation() {
  const { slide } = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useCallback((i: number) => void navigate({ to: ".", search: { slide: i + 1 }, replace: true }), [navigate]);
  return (
    <div className="min-h-screen bg-secondary/40">
      <SiteHeader />
      <main>
        <Deck name="Niramoy · Presentation" slides={SLIDES} index={(slide ?? 1) - 1} onGo={go} />
      </main>
      <SiteFooter />
    </div>
  );
}
