import { createFileRoute, Link } from "@tanstack/react-router";
import { Copy } from "lucide-react";
import { toast } from "sonner";

import { PageShell, Section } from "@/components/site/SiteChrome";
import { Button } from "@/components/ui/button";
import masterPrompt from "@/content/master-prompt.md?raw";

export const Route = createFileRoute("/docs/prompt")({
  head: () => ({
    meta: [
      { title: "Niramoy master prompt — the exact brief used to build the app" },
      { name: "description", content: "The full, unedited master prompt that the Niramoy clinic and patient queue demo was built from." },
      { property: "og:title", content: "Niramoy master prompt" },
      { property: "og:description", content: "The exact brief used to build the Niramoy demo." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PromptPage,
});

function PromptPage() {
  const copy = () => {
    navigator.clipboard.writeText(masterPrompt).then(
      () => toast.success("Prompt copied"),
      () => toast.error("Copying is not allowed in this browser. Select the text instead."),
    );
  };
  return (
    <PageShell eyebrow="Docs · Master prompt" title="The exact master prompt" intro="This is the brief the app was built from, shown word for word.">
      <Section title="Prompt">
        <div className="mb-4 grid gap-3 sm:max-w-md sm:grid-cols-2">
          <Button size="xl" onClick={copy}>
            <Copy /> Copy the prompt
          </Button>
          <Button asChild size="xl" variant="outline">
            <Link to="/docs">Back to docs</Link>
          </Button>
        </div>
        <pre className="whitespace-pre-wrap break-words rounded-3xl border border-border bg-card p-5 font-sans text-base leading-relaxed shadow-soft md:p-8">{masterPrompt}</pre>
      </Section>
    </PageShell>
  );
}
