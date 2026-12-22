import { createFileRoute } from "@tanstack/react-router";

import { DemoGate } from "@/components/app/DemoGate";

export const Route = createFileRoute("/demo-user")({
  head: () => ({
    meta: [
      { title: "Try Niramoy as a user — one-click demo" },
      { name: "description", content: "Opens the Niramoy demo evening as a patient, assistant or doctor with one click. No email and no password." },
      { property: "og:title", content: "Try Niramoy as a user" },
      { property: "og:description", content: "One-click demo with invented patients. No login." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <DemoGate target="user" />,
});
