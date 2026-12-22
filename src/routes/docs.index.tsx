import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";

import { Cards } from "@/components/site/Deck";
import { DataTable, PageShell, Section } from "@/components/site/SiteChrome";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/docs/")({
  head: () => ({
    meta: [
      { title: "Niramoy docs — reviewer test, role guides and route checklist" },
      { name: "description", content: "What Niramoy is, a 3-minute guided test for reviewers, a guide for each role, a checklist of every route and the master prompt used to build it." },
      { property: "og:title", content: "Niramoy docs" },
      { property: "og:description", content: "A 3-minute reviewer test, role guides and the full route checklist." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Docs,
});

const link = "font-semibold text-primary underline underline-offset-4";

function Docs() {
  return (
    <PageShell eyebrow="Docs" title="How to use and review Niramoy" intro="Niramoy (নিরাময়) is a clinic and patient queue platform for doctors' chambers in small towns of Bangladesh. This demo runs one invented evening at Sadar Road Chamber, Barishal, starting at 8:00 PM.">
      <Section title="What the app is">
        <Cards
          cols={3}
          items={[
            { title: "For patients", text: "A live serial with a time range and “Leave home at…”, a waitlist for their own doctor, a same-evening report lane and three follow-up questions on day 7. In Bangla or English." },
            { title: "For the chamber", text: "One assistant screen for tonight and a doctor screen with short summaries and a ranked follow-up list." },
            { title: "For the platform", text: "An admin area for approvals, AI agents, prompts, the decision log, the knowledge base, automations and settings, plus an audit." },
          ]}
        />
        <p className="mt-4 text-muted-foreground">There is no login. Each visitor works on a private copy of the sample data, which stays after a page refresh and can be reset from the top bar. SMS, payments and maps are simulated and marked “Sandbox”.</p>
      </Section>

      <Section title="3-minute guided test for reviewers" lead="Seven steps that exercise the main feature from every role.">
        <ol className="space-y-3">
          {[
            <>
              Open <Link to="/demo-user" className={link}>/demo-user</Link>. Skip or read the tour. You are Rahima Begum, serial 15. Note the time range and “Leave home at”.
            </>,
            <>
              Switch to <Link to="/app" search={{ role: "assistant" }} className={link}>Assistant</Link>. Under “Doctor is late” tap <strong>+15 min</strong>. The card “What the patient sees now” moves 15 minutes.
            </>,
            <>
              Tap <strong>Next patient</strong> once, then mark any waiting patient <strong>No-show</strong>. Switch to <Link to="/app" search={{ role: "patient" }} className={link}>Patient</Link>: “Now serving” is 12 and the range has changed.
            </>,
            <>
              Back as Assistant, in the Waitlist card tap <strong>Offer serial 27</strong> next to Abdul Karim. As Patient, the offer is now the first card; tap <strong>Accept the serial</strong>.
            </>,
            <>
              As Assistant, approve the Report Agent warning (“See the 5 report patients first”), and approve or edit one “AI suggestion” in the queue.
            </>,
            <>
              As Patient, answer the 7-day follow-up with <strong>Worse</strong>. Switch to <Link to="/app" search={{ role: "doctor" }} className={link}>Doctor</Link>: Rahima is at the top of the follow-up list. Tap <strong>Call me</strong>.
            </>,
            <>
              Open <Link to="/admin" search={{ section: "decisions" }} className={link}>Admin → AI decision log</Link> to see your decisions, then <Link to="/audit" className={link}>run the audit</Link>.
            </>,
          ].map((step, i) => (
            <li key={i} className="grid grid-cols-[auto_minmax(0,1fr)] gap-3 rounded-2xl border border-border bg-card p-4 shadow-soft">
              <span className="flex size-9 items-center justify-center rounded-full bg-primary font-display font-bold text-primary-foreground">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 text-muted-foreground">Extra checks: type “buke betha” in the booking box to see the emergency message; ask “report dekhabo kivabe?” under Ask Niramoy; press “Reset demo data” to start again at 8:00 PM.</p>
      </Section>

      <Section title="Guide for each role">
        <Cards
          items={[
            {
              title: "Patient (Rahima Begum)",
              text: "The most urgent item is always first: an offered serial, then the live turn, then a follow-up that is due, then booking. Set your travel time with − and +. Book for yourself or for Abdul Karim. A full doctor offers “Join waitlist”. “My reports are ready” joins tonight's report lane. Under Privacy you can see, delete and export what is stored.",
            },
            {
              title: "Chamber assistant (Shahin Alam)",
              text: "The top tiles show the doctor's status, who is inside, how many wait and the expected finish. “Next patient” finishes the current visit and calls the next. Each queue row has Call now, Skip, No-show and Cancel serial below the patient's details, and Approve, Edit, Reject for the AI summary. The Waitlist card offers freed serials; the Report lane card has “Reports first”.",
            },
            {
              title: "Doctor (Dr. Farhana Rahman)",
              text: "“With you now” shows the current patient and the approved summary beside their own words. “Next three” shows who follows. The follow-up list puts “worse” first; approve or edit the summary, then reply with Continue, Call me or Come back.",
            },
            {
              title: "Platform admin (Tanvir Ahmed)",
              text: "Use the side menu: approve Rupatali Health Point to make Dr. Nusrat Jahan bookable; switch an agent off and see the app fall back to “Demo logic”; edit a prompt; add a knowledge document; press Test on an automation and watch its run history grow.",
            },
          ]}
        />
      </Section>

      <Section title="Checklist of all routes">
        <DataTable
          caption="All routes"
          head={["Route", "What it shows"]}
          rows={[
            [<Link key="1" to="/" className={link}>/</Link>, "Home page: the problem, the story, the live queue with sample data, 3 steps, Try as User and Try as Admin"],
            [<Link key="2" to="/app" className={link}>/app</Link>, "The app with the role switcher: Patient, Assistant and Doctor"],
            [<Link key="3" to="/demo-user" className={link}>/demo-user</Link>, "One-click entry to the app as the patient"],
            [<Link key="4" to="/demo-admin" className={link}>/demo-admin</Link>, "One-click entry to the admin area"],
            [<Link key="5" to="/admin" className={link}>/admin</Link>, "Overview, users, approvals, AI agents, prompts, decision log, knowledge base, automations, settings, activity log"],
            [<Link key="6" to="/presentation" className={link}>/presentation</Link>, "8 slides with next and previous"],
            [<Link key="7" to="/pitchdeck" className={link}>/pitchdeck</Link>, "11-slide investor-style deck"],
            [<Link key="8" to="/architecture" className={link}>/architecture</Link>, "System diagram, layers, data flow and scaling"],
            [<Link key="9" to="/data" className={link}>/data</Link>, "Sources, APIs, tables, relationships, lineage, knowledge base and retention"],
            [<Link key="10" to="/security" className={link}>/security</Link>, "Authentication, roles, privacy, sovereignty, responsible AI, risks and gaps"],
            [<Link key="11" to="/audit" className={link}>/audit</Link>, "Run audit, print or export, and the searchable log of actions"],
            [<Link key="12" to="/docs" className={link}>/docs</Link>, "This page"],
            [<Link key="13" to="/docs/prompt" className={link}>/docs/prompt</Link>, "The exact master prompt used to build the app"],
          ]}
        />
        <Button asChild size="xl" className="mt-6">
          <Link to="/docs/prompt">
            Read the master prompt <ArrowRight />
          </Link>
        </Button>
      </Section>
    </PageShell>
  );
}
