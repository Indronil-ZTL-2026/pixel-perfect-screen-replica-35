import { Link } from "@tanstack/react-router";
import { ClipboardList, Clock, HelpCircle, RotateCcw, ShieldCheck, Stethoscope, UserRound } from "lucide-react";
import { useEffect, useState } from "react";

import { Brand } from "@/components/site/Brand";
import { LangToggle } from "@/components/site/LangToggle";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { resetDemo, useAct } from "@/lib/actions";
import { clock } from "@/lib/format";

export type DemoRole = "patient" | "assistant" | "doctor" | "admin";

const ROLES = [
  { id: "patient", label: "Patient", icon: UserRound },
  { id: "assistant", label: "Assistant", icon: ClipboardList },
  { id: "doctor", label: "Doctor", icon: Stethoscope },
  { id: "admin", label: "Admin", icon: ShieldCheck },
] as const;

const TOUR = [
  { title: "Welcome to the demo evening", text: "It is 8:00 PM at Sadar Road Chamber in Barishal. Dr. Farhana Rahman has 32 patients tonight. Every patient here is invented, and you have your own private copy of the data." },
  { title: "Switch roles at the top", text: "Use Patient, Assistant, Doctor and Admin to see the same evening from each side. As the patient you are Rahima Begum, serial 15." },
  { title: "Move the queue as the assistant", text: "Tap Next patient, Doctor is late, Skip or No-show. Then switch back to Patient: the time range and “Leave home at” have already changed." },
  { title: "Offer a freed serial", text: "Serial 27 was cancelled. As the assistant, offer it to Abdul Karim on the waitlist. Rahima booked for him, so the offer appears at the top of her screen." },
  { title: "Start again any time", text: "“Reset demo data” puts everything back to 8:00 PM. You can open this tour again with the Tour button." },
];

const TOUR_KEY = "niramoy-tour-done";

export function DemoBar({ role, nowMin, showLang }: { role: DemoRole; nowMin: number | null; showLang: boolean }) {
  const { run, busy } = useAct();
  const [tourOpen, setTourOpen] = useState(false);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (window.localStorage.getItem(TOUR_KEY) !== "1") setTourOpen(true);
  }, []);

  const closeTour = () => {
    window.localStorage.setItem(TOUR_KEY, "1");
    setTourOpen(false);
    setStep(0);
  };
  const current = TOUR[step] ?? TOUR[0];

  return (
    <header className="no-print sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
        <Brand />
        <div className="flex flex-wrap items-center gap-2">
          {nowMin != null ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-sm font-semibold text-secondary-foreground" title="The demo evening always starts at 8:00 PM">
              <Clock className="size-4" /> Demo clock {clock(nowMin)}
            </span>
          ) : null}
          {showLang ? <LangToggle /> : null}
          <Button variant="outline" size="sm" onClick={() => setTourOpen(true)}>
            <HelpCircle /> Tour
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="outline" size="sm" disabled={busy === "reset"}>
                <RotateCcw /> Reset demo data
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Reset your demo data?</AlertDialogTitle>
                <AlertDialogDescription>Everything you changed is removed and the evening starts again at 8:00 PM. Only your own copy is affected.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Keep my changes</AlertDialogCancel>
                <AlertDialogAction onClick={() => void run("reset", resetDemo, "Demo data reset. It is 8:00 PM again.")}>Reset</AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
      <nav aria-label="Switch role" className="mx-auto max-w-6xl px-4 pb-2.5">
        <ul className="grid grid-cols-4 gap-1 rounded-2xl bg-secondary p-1">
          {ROLES.map((r) => {
            const active = r.id === role;
            const cls = `flex items-center justify-center gap-1.5 rounded-xl px-2 py-2.5 text-sm font-semibold transition-colors sm:text-base ${active ? "bg-primary text-primary-foreground shadow-sm" : "text-secondary-foreground hover:bg-accent"}`;
            return (
              <li key={r.id}>
                {r.id === "admin" ? (
                  <Link to="/admin" className={cls} aria-current={active ? "page" : undefined}>
                    <r.icon className="hidden size-4 sm:block" /> {r.label}
                  </Link>
                ) : (
                  <Link to="/app" search={{ role: r.id }} className={cls} aria-current={active ? "page" : undefined}>
                    <r.icon className="hidden size-4 sm:block" /> {r.label}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>

      <Dialog open={tourOpen} onOpenChange={(open) => (open ? setTourOpen(true) : closeTour())}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{current?.title}</DialogTitle>
            <DialogDescription className="text-base text-muted-foreground">{current?.text}</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground" aria-live="polite">
            Step {step + 1} of {TOUR.length}
          </p>
          <DialogFooter className="gap-2 sm:justify-between">
            <Button variant="ghost" onClick={closeTour}>
              Skip tour
            </Button>
            <div className="flex gap-2">
              {step > 0 ? (
                <Button variant="outline" onClick={() => setStep(step - 1)}>
                  Back
                </Button>
              ) : null}
              {step < TOUR.length - 1 ? <Button onClick={() => setStep(step + 1)}>Next</Button> : <Button onClick={closeTour}>Start the demo</Button>}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </header>
  );
}

export function LoadingScreen({ label = "Loading tonight's chamber…" }: { label?: string }) {
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-4 py-10" role="status" aria-label={label}>
      <div className="h-8 w-2/3 animate-pulse rounded-xl bg-muted" />
      <div className="h-40 animate-pulse rounded-3xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 animate-pulse rounded-3xl bg-muted" />
        <div className="h-28 animate-pulse rounded-3xl bg-muted" />
      </div>
      <p className="text-center text-muted-foreground">{label}</p>
    </div>
  );
}

export function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center" role="alert">
      <h1 className="text-2xl font-bold text-primary-deep">The demo data did not load</h1>
      <p className="mt-2 text-muted-foreground">{message}</p>
      <Button size="xl" className="mt-6" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
