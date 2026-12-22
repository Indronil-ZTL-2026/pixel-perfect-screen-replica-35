import { createFileRoute } from "@tanstack/react-router";

import { Bullets, Cards } from "@/components/site/Deck";
import { DataTable, PageShell, Section } from "@/components/site/SiteChrome";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Niramoy security — roles, privacy, data sovereignty and risks" },
      { name: "description", content: "How Niramoy handles authentication, roles, encryption, consent, data sovereignty and responsible AI, with a risk table and an honest list of what a real launch still needs." },
      { property: "og:title", content: "Niramoy security and privacy" },
      { property: "og:description", content: "Authentication, permissions, privacy, responsible-AI controls, risks and remaining gaps." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Security,
});

function Security() {
  return (
    <PageShell eyebrow="Security and privacy" title="What protects patients in Niramoy, and what does not yet" intro="This page separates what is built and working in this demo from what a real launch with real patients would still need. Nothing here is a certification.">
      <Section title="Authentication">
        <Cards
          items={[
            { title: "In this demo", text: "Each visitor gets an anonymous session with one click: no email, no password, no login wall. The session proves only “this is the same browser as before”. It lets the database keep each visitor's copy private." },
            { title: "For a real launch", text: "Patients sign in with a one-time code sent to their phone. Assistants, doctors and admins sign in with a password and a second factor. Staff accounts are created by an admin, never self-registered." },
          ]}
        />
      </Section>

      <Section title="Roles and permissions" lead="The intended permissions for each role. In the demo every visitor may open every role, so these are shown by the screens rather than enforced per account.">
        <DataTable
          caption="Roles and permissions"
          head={["Action", "Patient", "Assistant", "Doctor", "Admin"]}
          rows={[
            ["See own serial, range and “leave home at”", "Yes", "–", "–", "–"],
            ["Book, cancel, join waitlist or report lane", "Own and family", "For walk-ins", "–", "–"],
            ["Move the queue: Next, Late, Skip, No-show", "–", "Yes", "–", "–"],
            ["Offer a freed serial", "–", "Yes", "–", "–"],
            ["Approve intake summary or report warning", "–", "Yes", "–", "–"],
            ["Read patient summary", "–", "Tonight's queue", "Own patients", "–"],
            ["Approve follow-up summary, reply to patient", "–", "–", "Yes", "–"],
            ["Approve chambers, manage users", "–", "–", "–", "Yes"],
            ["Switch agents, edit prompts and knowledge base", "–", "–", "–", "Yes"],
            ["Read AI decision log and activity log", "–", "–", "–", "Yes"],
            ["See, export or delete own data and AI memory", "Yes", "–", "–", "–"],
          ]}
        />
      </Section>

      <Section title="Encryption and secrets">
        <Bullets
          items={[
            "All traffic between the browser, the app and the database uses HTTPS.",
            "The database encrypts stored data at rest; this is provided by the managed platform, not by code in this app.",
            "The key for the AI service exists only on the server. It is not in the browser bundle and not in the repository.",
            "The only key in the browser is the public one that identifies the project; it grants nothing without the row-level rules.",
            "Phone numbers in the sample data are stored already masked (017*****123), so the demo never holds a full number.",
          ]}
        />
      </Section>

      <Section title="Privacy and consent">
        <Cards
          items={[
            { title: "Consent for AI memory", text: "A switch on the patient screen. Switching it off deletes everything remembered. Nothing new is remembered while it is off." },
            { title: "See and delete", text: "“See what AI remembers” lists every item. “Delete my memory” removes them. “Export my data” downloads a file. “Delete all my data” removes the visitor's whole copy from the database." },
            { title: "Minimum data", text: "The app asks for a name, age, village, a masked phone and the complaint. It does not ask for national ID, address or photographs." },
            { title: "AI sees little", text: "The AI service receives the complaint text and age, or the three follow-up answers. It does not receive the name, phone or village." },
          ]}
        />
      </Section>

      <Section title="Compliance">
        <p className="max-w-3xl text-muted-foreground">
          Niramoy has no certification and has had no legal review. A real launch in Bangladesh needs advice from a local lawyer on the data-protection and digital-health rules in force at that time, written agreements with each chamber on who is responsible for patient records, and registration where required. The app is a scheduling and communication tool; it is designed not to act as a medical device because it never diagnoses or advises treatment.
        </p>
      </Section>

      <Section title="Data sovereignty">
        <DataTable
          caption="Data sovereignty"
          head={["Question", "Answer"]}
          rows={[
            ["Where does the data live?", "In one managed Postgres database run by the hosting platform. The demo does not choose the country of the data centre. A real launch must pick a region and state it to chambers and patients; storage inside Bangladesh may be required."],
            ["Who owns it?", "Patient records belong to the patient and the treating chamber. The platform processes them on the chamber's behalf. In this demo all records are invented."],
            ["Export on request", "Built: “Export my data” on the patient screen downloads the person's serials, waitlist entries, follow-ups and AI memory as a file."],
            ["Delete on request", "Built: “Delete my memory” and “Delete all my data” on the patient screen remove the data from the database immediately."],
            ["Does data leave the database?", "Only the complaint text or follow-up answers go to the AI service, without identity. SMS is simulated, so no message leaves."],
          ]}
        />
      </Section>

      <Section title="Responsible-AI controls">
        <Bullets
          items={[
            "Every AI result carries the label “AI suggestion”, a one-sentence reason, and Approve, Edit and Reject buttons for the person who decides.",
            "Fixed safety rules are added to every prompt on the server: never diagnose, never prescribe, never change a medicine. Admins can edit prompts but not these rules.",
            "An emergency word check in English, Bangla and Banglish runs before booking, follow-up and questions, in the browser and again on the server.",
            "The patient's own words are always stored and shown beside the summary; a rejected summary is hidden from the doctor.",
            "When the live AI is slow, off or unavailable, built-in rules answer and the result is labelled “Demo logic”.",
            "Each agent has an on/off switch, and every result is written to the AI decision log with input, output, confidence and who approved it.",
            "The Knowledge Agent answers only from published documents, names the document, and says “I do not know” when nothing matches.",
          ]}
        />
      </Section>

      <Section title="Risks and how each is reduced">
        <DataTable
          caption="Risk table"
          head={["Risk", "Effect", "How it is reduced", "What remains"]}
          rows={[
            ["An emergency is treated as a normal booking", "Dangerous delay", "Emergency word check before any queue step; 999 message shown at once", "Word lists miss unusual phrasing; needs clinical review"],
            ["AI summary drops or invents a symptom", "Doctor is misled", "Assistant approves each summary; original words always shown; rejected summaries hidden", "A hurried assistant may approve without reading"],
            ["AI gives medical advice", "Harm, legal exposure", "Fixed server-side rules, strict output format, symptom questions redirected to booking", "Model behaviour cannot be proven for every input"],
            ["A wrong time estimate makes a patient miss the turn", "Lost visit", "Range not a single time, 5-minute margin, skipped patients can be called back", "Sudden long visits still shift the range"],
            ["One visitor reads another's data", "Privacy breach", "Row-level rules on every table tied to the visitor's session; audit checks this live", "Rules must be re-tested after every schema change"],
            ["Staff misuse of patient data", "Privacy breach", "Activity log of every action with name and role", "Demo has no per-account access limits"],
            ["AI service outage during the evening", "Features stop", "Rule fallback for every AI feature; queue runs on arithmetic only", "Summaries are less helpful in fallback"],
            ["Lost phone or shared family phone", "Others see the serial", "Masked phone, no test results or prescriptions stored", "Complaint text is visible on the phone"],
          ]}
        />
      </Section>

      <Section title="What a real launch still needs" lead="An honest list. None of these is done.">
        <div className="rounded-3xl border-2 border-coral bg-coral-soft/60 p-6">
          <Bullets
            items={[
              "Real sign-in: phone one-time codes for patients, passwords with a second factor for staff.",
              "Permissions enforced per account in the database, not only by which screen is open.",
              "A chosen data region and a written data-processing agreement with each chamber.",
              "Legal review against Bangladesh's data-protection and health rules.",
              "Clinical review of every prompt, the emergency word list and the follow-up questions, by doctors, in Bangla.",
              "An independent security test and a tested backup and restore.",
              "A real SMS provider with delivery reports, and patient opt-out from messages.",
              "Automatic deletion of old data according to the retention table, and rate limits on AI calls.",
              "Monitoring, alerts and someone on call during chamber hours.",
              "An accessibility test with real patients on low-cost phones and a screen reader in Bangla.",
            ]}
          />
        </div>
      </Section>
    </PageShell>
  );
}
