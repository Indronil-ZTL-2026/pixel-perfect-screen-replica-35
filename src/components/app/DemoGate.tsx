import { useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

import { BrandMark } from "@/components/site/Brand";
import { Button } from "@/components/ui/button";
import { ensureDemo } from "@/lib/demo";

/** Opens the visitor's private demo copy and sends them straight in. */
export function DemoGate({ target }: { target: "user" | "admin" }) {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    ensureDemo()
      .then(() => {
        if (cancelled) return;
        if (target === "admin") void navigate({ to: "/admin", replace: true });
        else void navigate({ to: "/app", search: { role: "patient" }, replace: true });
      })
      .catch((e: unknown) => {
        if (!cancelled) setError(e instanceof Error ? e.message : "The demo could not be opened.");
      });
    return () => {
      cancelled = true;
    };
  }, [navigate, target, attempt]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-5 bg-secondary/50 px-4 text-center">
      <BrandMark className="size-16" />
      {error ? (
        <>
          <h1 className="text-2xl font-bold text-primary-deep">The demo did not open</h1>
          <p role="alert" className="max-w-md text-muted-foreground">
            {error}
          </p>
          <Button size="xl" onClick={() => setAttempt((a) => a + 1)}>
            Try again
          </Button>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold text-primary-deep">{target === "admin" ? "Opening the admin demo" : "Opening the demo evening"}</h1>
          <p className="flex items-center gap-2 text-muted-foreground" role="status">
            <Loader2 className="size-5 animate-spin" /> Preparing your own copy of the sample data. No login needed.
          </p>
        </>
      )}
    </main>
  );
}
