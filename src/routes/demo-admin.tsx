import { createFileRoute } from "@tanstack/react-router";

import { DemoGate } from "@/components/app/DemoGate";

export const Route = createFileRoute("/demo-admin")({
  head: () => ({
    meta: [
      { title: "Try Niramoy as an admin — one-click demo" },
      { name: "description", content: "Opens the Niramoy demo evening in the admin area with one click. No email and no password." },
      { property: "og:title", content: "Try Niramoy as an admin" },
      { property: "og:description", content: "One-click demo with invented patients. No login." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: () => <DemoGate target="admin" />,
});
