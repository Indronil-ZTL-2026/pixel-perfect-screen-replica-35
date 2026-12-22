import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback } from "react";

import { Bullets, Cards, Deck, type Slide } from "@/components/site/Deck";
import { Assumption, DataTable, SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/pitchdeck")({
  validateSearch: (search: Record<string, unknown>): { slide?: number } => {
    const n = Number(search["slide"]);
    return Number.isInteger(n) && n >= 1 ? { slide: n } : {};
  },
  head: () => ({
    meta: [
      { title: "Niramoy pitch deck — clinic queue platform for small towns" },
      { name: "description", content: "Investor-style deck for Niramoy in 11 slides: problem, solution, why now, product, market, traction plan, business model in taka, competition, growth and the ask." },
      { property: "og:title", content: "Niramoy pitch deck" },
      { property: "og:description", content: "An 11-slide investor-style deck for a clinic and patient queue platform in Bangladesh." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PitchDeck,
});

const SLIDES: Slide[] = [
  {
    kicker: "Title",
    title: "Niramoy (নিরাময়): the live queue for the small-town doctor's chamber",
    body: (
      <div>
        <p className="max-w-3xl">Patients see their real turn and when to leave home. Assistants run the whole evening from one screen. Doctors get short summaries and a follow-up list that puts “worse” first.</p>
        <p className="mt-4 text-base text-muted-foreground">Stage: working demo with invented data. No customers, revenue or partners yet.</p>
        <Button asChild size="xl" className="mt-6">
          <Link to="/demo-user">Open the live demo</Link>
        </Button>
      </div>
    ),
  },
  {
    kicker: "Problem",
    title: "A visit to a trusted doctor costs a village family two or three days",
    body: (
      <Bullets
        items={[
          "No serial with the patient's own doctor for 3 to 4 days.",
          "A guessed time, then 1 to 2 extra hours of waiting.",
          "Reports ready after the doctor has left: a second day lost.",
          "No affordable way to say “the medicine is not working” on day 7.",
          "The assistant manages 30 to 35 patients an evening by phone and paper.",
        ]}
      />
    ),
  },
  {
    kicker: "Solution",
    title: "One product that fixes each of those moments",
    body: (
      <Cards
        cols={3}
        items={[
          { title: "Live queue", text: "Serial, time range and “Leave home at…”, updated on every assistant action." },
          { title: "Smart waitlist", text: "Cancelled serials go to the doctor's own waiting patients in one tap." },
          { title: "Report fast lane", text: "Same-evening report visits, with a warning before the doctor leaves." },
          { title: "7-day follow-up", text: "Three questions from home; the doctor replies in one tap." },
          { title: "Assistant screen", text: "Tonight's queue, waitlist, report lane and finishing time together." },
          { title: "Supervised AI", text: "Summaries and estimates with a human approving every suggestion." },
        ]}
      />
    ),
  },
  {
    kicker: "Why now",
    title: "The phone is already in the family; the queue is still on paper",
    body: (
      <Bullets
        items={[
          "Mobile internet and mobile money are part of daily life in district towns, so a web link by SMS is a familiar thing to open.",
          "Language models can now read Bangla and Banglish well enough to shorten a complaint, which was not practical a few years ago.",
          "Doctor-booking apps have concentrated on big cities and on booking, not on the evening itself in a small chamber.",
          <Assumption key="a">Chamber assistants will accept a phone screen if it removes “when is my turn?” calls. This is the first thing a pilot must prove.</Assumption>,
        ]}
      />
    ),
  },
  {
    kicker: "Product",
    title: "Built and working today",
    body: (
      <div>
        <Cards
          items={[
            { title: "Patient web app", text: "Bangla and English, large buttons, works on a small phone. Urgent items first: offer, live turn, follow-up, booking." },
            { title: "Assistant screen", text: "Next, Doctor is late, Skip, No-show, waitlist offers, report lane and expected finishing time." },
            { title: "Doctor screen", text: "Current patient summary, next three, and the ranked follow-up list with one-tap replies." },
            { title: "Admin", text: "Approvals, AI agents with on/off switches, prompt library, decision log, knowledge base, automations and audit." },
          ]}
        />
        <p className="mt-4 text-base text-muted-foreground">SMS, payments and maps are simulated and marked “Sandbox”.</p>
      </div>
    ),
  },
  {
    kicker: "Market",
    title: "Sized from the bottom up, with every guess labelled",
    body: (
      <div>
        <DataTable
          caption="Market sizing assumptions"
          head={["Step", "Number", "Source"]}
          rows={[
            ["Districts in Bangladesh", "64", "Public administrative fact"],
            ["Chambers per district town", <Assumption key="1">100</Assumption>, "To be counted in Barishal first"],
            ["Chambers that would pay", <Assumption key="2">1 in 5</Assumption>, "To be tested in the pilot"],
            ["Paying chambers at that rate", <Assumption key="3">about 1,280</Assumption>, "64 × 100 × 20%"],
            ["Yearly revenue at ৳1,500 a month", <Assumption key="4">about ৳2.3 crore</Assumption>, "1,280 × ৳1,500 × 12"],
          ]}
        />
        <p className="mt-3 text-base text-muted-foreground">Upazila towns and neighbouring countries are not included in this figure.</p>
      </div>
    ),
  },
  {
    kicker: "Traction plan",
    title: "No traction yet. This is the plan to earn it.",
    body: (
      <DataTable
        caption="Traction plan"
        head={["Period", "Goal", "Proof we will show"]}
        rows={[
          ["Months 1–2", "1 pilot chamber in Barishal", "Waiting minutes before and after; assistant uses it every evening"],
          ["Months 3–4", "5 chambers near one diagnostic centre", "Share of report patients seen the same evening"],
          ["Months 5–8", "25 chambers in Barishal town", "First paid subscriptions; follow-up answer rate"],
          ["Months 9–12", "A second district town", "Cost to sign and train one chamber"],
        ]}
      />
    ),
  },
  {
    kicker: "Business model",
    title: "The chamber pays; the patient never pays to wait",
    body: (
      <div>
        <DataTable
          caption="Example prices"
          head={["Plan", "Example price", "Includes"]}
          rows={[
            ["Starter", "৳0 for 2 months", "Live queue and assistant screen for one doctor"],
            ["Chamber", "৳1,500 per doctor per month", "Queue, waitlist, report lane, follow-up, 500 SMS"],
            ["Chamber Plus", "৳2,500 per doctor per month", "Everything, AI summaries, 1,500 SMS, two assistants"],
            ["Extra SMS", "৳0.50 each", "Beyond the plan's allowance"],
          ]}
        />
        <p className="mt-3 text-base">
          <Assumption>These prices are examples for discussion. They have not been tested with any chamber.</Assumption>
        </p>
      </div>
    ),
  },
  {
    kicker: "Competition",
    title: "What chambers use today",
    body: (
      <DataTable
        caption="Competition"
        head={["Option", "Live turn and “leave home at”", "Waitlist for own doctor", "Report fast lane", "7-day follow-up"]}
        rows={[
          ["Paper serial list and phone calls", "No", "By memory", "No", "No"],
          ["Big-city doctor booking apps", "Usually a fixed slot time", "Usually no", "No", "Usually no"],
          ["Hospital queue token displays", "Number only, inside the building", "No", "No", "No"],
          ["WhatsApp or Facebook page of the chamber", "No", "By hand", "No", "By hand"],
          ["Niramoy", "Yes", "Yes, one tap", "Yes, with a warning", "Yes, ranked for the doctor"],
        ]}
      />
    ),
  },
  {
    kicker: "Growth",
    title: "Built so the country is a setting, not a rewrite",
    body: (
      <Bullets
        items={[
          "Country, language, currency and time zone are stored as settings, and every screen text already exists in two languages.",
          "The same evening-chamber pattern exists in West Bengal, Nepal, Sri Lanka and Pakistan; each needs its own language, emergency number and health-data rules.",
          "Order: more towns in Bangladesh first, then one neighbouring market with a local partner.",
          <Assumption key="a">A new country needs about three months for translation, legal review and one pilot chamber.</Assumption>,
        ]}
      />
    ),
  },
  {
    kicker: "Investment ask",
    title: "A small pre-seed round to prove it in one town",
    body: (
      <div>
        <p>
          <Assumption>We are asking for ৳1.2 crore for 12 months.</Assumption>
        </p>
        <div className="mt-4">
          <Cards
            cols={3}
            items={[
              { title: "50% · Product", text: "Two engineers: phone sign-in, real SMS, offline-tolerant assistant screen." },
              { title: "30% · Field work", text: "Two people in Barishal to sign, train and support the first 25 chambers." },
              { title: "20% · Safety and legal", text: "Clinical review of prompts, data-protection advice, security testing." },
            ]}
          />
        </div>
        <p className="mt-4 text-base text-muted-foreground">Milestone for the next round: 25 paying chambers and published before-and-after waiting numbers.</p>
      </div>
    ),
  },
];

function PitchDeck() {
  const { slide } = Route.useSearch();
  const navigate = Route.useNavigate();
  const go = useCallback((i: number) => void navigate({ to: ".", search: { slide: i + 1 }, replace: true }), [navigate]);
  return (
    <div className="min-h-screen bg-secondary/40">
      <SiteHeader />
      <main>
        <Deck name="Niramoy · Pitch deck" slides={SLIDES} index={(slide ?? 1) - 1} onGo={go} />
      </main>
      <SiteFooter />
    </div>
  );
}
