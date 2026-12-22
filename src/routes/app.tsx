import { createFileRoute } from "@tanstack/react-router";

import { AssistantView } from "@/components/app/AssistantView";
import { DemoBar, ErrorScreen, LoadingScreen } from "@/components/app/DemoBar";
import { DoctorView } from "@/components/app/DoctorView";
import { PatientView } from "@/components/app/PatientView";
import { useCore, useDemoSync, useNowMin } from "@/lib/demo";

type AppRole = "patient" | "assistant" | "doctor";

export const Route = createFileRoute("/app")({
  validateSearch: (search: Record<string, unknown>): { role?: AppRole } => {
    const role = search["role"];
    return role === "assistant" || role === "doctor" || role === "patient" ? { role } : {};
  },
  head: () => ({
    meta: [
      { title: "Niramoy app — live queue, waitlist, report lane and follow-up" },
      { name: "description", content: "The Niramoy demo evening: see the live serial as a patient, run the queue as the chamber assistant, and answer follow-ups as the doctor." },
      { property: "og:title", content: "Niramoy app — the demo evening" },
      { property: "og:description", content: "Live queue, smart waitlist, report fast lane and 7-day follow-up, from every role." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AppPage,
});

function AppPage() {
  const role = Route.useSearch().role ?? "patient";
  const core = useCore();
  const now = useNowMin(core.data?.state.clock_started_at);
  useDemoSync();
  const ctx = core.data ? { core: core.data, now } : null;

  return (
    <div className="min-h-screen bg-secondary/30">
      <DemoBar role={role} nowMin={core.data ? now : null} showLang={role === "patient"} />
      <main>
        {core.isLoading ? <LoadingScreen /> : null}
        {core.isError && !core.data ? <ErrorScreen message={core.error.message} onRetry={() => void core.refetch()} /> : null}
        {ctx && role === "patient" ? <PatientView ctx={ctx} /> : null}
        {ctx && role === "assistant" ? <AssistantView ctx={ctx} /> : null}
        {ctx && role === "doctor" ? <DoctorView ctx={ctx} /> : null}
      </main>
    </div>
  );
}
