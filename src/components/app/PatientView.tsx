import { useServerFn } from "@tanstack/react-start";
import { CalendarPlus, Clock, FileCheck2, Gift, Home, Loader2, MessageCircleHeart, Minus, Plus, Radio, Users } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Tables } from "@/integrations/supabase/types";
import { acceptOffer, answerFollowup, bookSerial, cancelEntry, declineOffer, joinReportLane, joinWaitlist, remember, REPLY_TEXT, setTravelMin, useAct, type Ctx } from "@/lib/actions";
import { runFollowupAgent, runIntakeAgent } from "@/lib/ai.functions";
import { doctorOf, patientOf, settingsOf } from "@/lib/demo";
import { clock, range, taka, when } from "@/lib/format";
import { useI18n } from "@/lib/i18n";
import { DEFAULT_VISIT_MIN, estimateFor, estimateReason, sessionStats } from "@/lib/queue";
import { ruleFollowup, ruleIntake, type Suggestion } from "@/lib/rules";
import { findEmergency } from "@/lib/safety";

import { KnowledgeAsk } from "./KnowledgeAsk";
import { MemoryPanel } from "./MemoryPanel";
import { Chip, EmergencyBanner, orSlowFallback, Panel, SandboxBadge } from "./shared";

export function PatientView({ ctx }: { ctx: Ctx }) {
  const { core } = ctx;
  const { t, lang, n } = useI18n();
  const me = core.state.me_patient_id;
  const family = core.patients.filter((p) => p.id === me || p.guardian_id === me);
  const ids = new Set(family.map((p) => p.id));
  const [draft, setDraft] = useState("");

  const offers = core.waitlist.filter((w) => w.status === "offered" && ids.has(w.patient_id));
  const live = core.queue.filter((e) => ids.has(e.patient_id) && ["waiting", "serving", "skipped"].includes(e.status)).sort((a, b) => (a.session_id === b.session_id ? a.serial - b.serial : a.session_id.localeCompare(b.session_id)));
  const waiting = core.waitlist.filter((w) => w.status === "waiting" && ids.has(w.patient_id));
  const due = core.followups.filter((f) => f.status === "due" && ids.has(f.patient_id));
  const answered = core.followups.filter((f) => f.status === "answered" && ids.has(f.patient_id));
  const name = (id: string) => {
    const p = patientOf(core, id);
    return p ? (lang === "bn" ? p.name_bn : p.name) : "";
  };

  const goBook = (words: string) => {
    setDraft(words);
    document.getElementById("book")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
      <div>
        <h1 className="text-3xl font-bold text-primary-deep">{t("Hello, Rahima Begum", "আসসালামু আলাইকুম, রহিমা বেগম")}</h1>
        <p className="mt-1 text-muted-foreground">{t("Charbaria village · 017*****123 · You also book for Abdul Karim.", "চরবাড়িয়া গ্রাম · 017*****123 · আপনি আব্দুল করিমের জন্যও সিরিয়াল নেন।")}</p>
      </div>

      {offers.map((w) => (
        <OfferCard key={w.id} ctx={ctx} w={w} who={name(w.patient_id)} />
      ))}

      {live.map((e) => (
        <LiveCard key={e.id} ctx={ctx} entry={e} who={name(e.patient_id)} mine={e.patient_id === me} />
      ))}

      {waiting.map((w) => {
        const all = core.waitlist.filter((x) => x.status === "waiting" && x.doctor_id === w.doctor_id);
        const doctor = doctorOf(core, w.doctor_id);
        return (
          <Panel key={w.id} title={t("On the waitlist", "ওয়েটলিস্টে আছেন")} icon={<Users />}>
            <p className="text-lg">
              <span className="font-semibold">{name(w.patient_id)}</span> · {lang === "bn" ? doctor?.name_bn : doctor?.name}
            </p>
            <p className="mt-1 text-muted-foreground">
              {t(`Place ${all.findIndex((x) => x.id === w.id) + 1} of ${all.length}. When someone cancels, the chamber offers the serial and it appears at the top of this screen.`, `${n(all.length)} জনের মধ্যে ${n(all.findIndex((x) => x.id === w.id) + 1)} নম্বরে। কেউ বাতিল করলে চেম্বার সিরিয়ালটি অফার করবে, তখন এই স্ক্রিনের উপরে দেখা যাবে।`)}
            </p>
          </Panel>
        );
      })}

      {due.map((f) => (
        <FollowupForm key={f.id} ctx={ctx} f={f} who={name(f.patient_id)} />
      ))}

      {answered.map((f) => (
        <Panel key={f.id} title={t("Your 7-day follow-up", "আপনার ৭ দিনের ফলো-আপ")} icon={<MessageCircleHeart />}>
          <p>
            {t("You answered:", "আপনার উত্তর:")}{" "}
            <span className="font-semibold">{f.feeling === "worse" ? t("Worse", "খারাপ") : f.feeling === "same" ? t("Same", "একই রকম") : t("Better", "ভালো")}</span>
          </p>
          {f.doctor_reply ? (
            <p className="mt-3 rounded-2xl bg-secondary p-4 text-lg font-semibold text-secondary-foreground">
              {t("Doctor's reply:", "ডাক্তারের উত্তর:")} {lang === "bn" ? REPLY_TEXT[f.doctor_reply]?.bn : REPLY_TEXT[f.doctor_reply]?.en}
            </p>
          ) : (
            <p className="mt-2 text-muted-foreground">{t("The doctor has your answers and will reply with: continue, call me, or come back.", "ডাক্তার আপনার উত্তর পেয়েছেন। তিনি জানাবেন: চালিয়ে যান, ফোন করুন, অথবা আসুন।")}</p>
          )}
        </Panel>
      ))}

      <BookingPanel ctx={ctx} family={family} draft={draft} setDraft={setDraft} />
      <ReportPanel ctx={ctx} family={family} />
      <KnowledgeAsk ctx={ctx} onBook={goBook} />
      <MemoryPanel ctx={ctx} />
    </div>
  );
}

function OfferCard({ ctx, w, who }: { ctx: Ctx; w: Tables<"waitlist_entries">; who: string }) {
  const { t, n } = useI18n();
  const { run, busy } = useAct();
  return (
    <Panel tone="alert" title={t("A serial is free for you tonight", "আজ রাতে আপনার জন্য একটি সিরিয়াল খালি হয়েছে")} icon={<Gift />}>
      <p className="text-lg">
        {t(`Serial ${w.offered_serial ?? ""} with Dr. Farhana Rahman is offered to ${who}.`, `ডা. ফারহানা রহমানের ${n(w.offered_serial ?? "")} নম্বর সিরিয়াল ${who}-কে অফার করা হয়েছে।`)}
      </p>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button size="xl" disabled={busy != null} onClick={() => void run("accept", () => acceptOffer(ctx, w, "patient"), t("Serial accepted", "সিরিয়াল নেওয়া হয়েছে"))}>
          {t("Accept the serial", "সিরিয়ালটি নিন")}
        </Button>
        <Button size="xl" variant="outline" disabled={busy != null} onClick={() => void run("decline", () => declineOffer(ctx, w, "patient"), t("Offer declined", "অফার ফিরিয়ে দেওয়া হয়েছে"))}>
          {t("No, thank you", "না, ধন্যবাদ")}
        </Button>
      </div>
    </Panel>
  );
}

function LiveCard({ ctx, entry, who, mine }: { ctx: Ctx; entry: Tables<"queue_entries">; who: string; mine: boolean }) {
  const { core, now } = ctx;
  const { t, lang, n } = useI18n();
  const { run, busy } = useAct();
  const session = core.sessions.find((s) => s.id === entry.session_id);
  const doctor = session ? doctorOf(core, session.doctor_id) : undefined;
  if (!session) return null;
  const travel = core.state.travel_min;
  const queueAgentOn = core.agents.find((a) => a.id === "queue")?.enabled ?? false;
  const label = entry.lane === "report" ? `R${entry.serial}` : String(entry.serial);
  const future = session.day_offset > 0;

  let body;
  if (future) {
    const mid = session.starts_min + (entry.serial - 1) * DEFAULT_VISIT_MIN;
    body = (
      <>
        <div className="rounded-2xl bg-primary p-4 text-center text-primary-foreground">
          <p className="text-sm text-primary-foreground/80">{t("Your serial tomorrow", "আগামীকাল আপনার সিরিয়াল")}</p>
          <p className="font-display text-6xl font-bold">{n(label)}</p>
        </div>
        <p className="mt-3 text-lg">
          {t("First estimate:", "প্রাথমিক সময়:")} <span className="font-semibold">{when(mid - 15, lang)} – {clock(mid + 15, lang)}</span>
        </p>
        <p className="text-sm text-muted-foreground">{t("The live time appears here when the chamber opens.", "চেম্বার খুললে এখানে লাইভ সময় দেখা যাবে।")}</p>
      </>
    );
  } else {
    const stats = sessionStats(core.queue, session, now, settingsOf(core));
    const est = estimateFor(stats, entry.id, now, travel);
    const serving = stats.serving;
    const servingLabel = serving ? (serving.lane === "report" ? `R${serving.serial}` : String(serving.serial)) : "–";
    body = (
      <>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-secondary p-4 text-center">
            <p className="text-sm font-medium text-muted-foreground">{t("Now serving", "এখন চলছে")}</p>
            <p key={servingLabel} className="font-display text-6xl font-bold text-primary animate-number-tick" data-testid="now-serving">
              {n(servingLabel)}
            </p>
          </div>
          <div className="rounded-2xl bg-primary p-4 text-center text-primary-foreground">
            <p className="text-sm font-medium text-primary-foreground/80">{mine ? t("You are", "আপনি") : who}</p>
            <p className="font-display text-6xl font-bold" data-testid="my-serial">
              {n(label)}
            </p>
          </div>
        </div>
        {entry.status === "serving" ? (
          <p className="mt-4 rounded-2xl bg-coral-soft p-4 text-xl font-bold text-coral-foreground">{t("It is your turn now. Please go in.", "এখন আপনার পালা। ভেতরে যান।")}</p>
        ) : entry.status === "skipped" ? (
          <p className="mt-4 rounded-2xl bg-coral-soft p-4 text-lg font-semibold text-coral-foreground">{t("You were called but not present. Tell the assistant when you arrive and you will be called next.", "আপনাকে ডাকা হয়েছিল কিন্তু আপনি ছিলেন না। পৌঁছে সহকারীকে জানান, এরপরই ডাকা হবে।")}</p>
        ) : est && queueAgentOn ? (
          <div key={`${est.low}-${est.high}`} className="animate-queue-pop">
            <div className="mt-4 rounded-2xl border border-border bg-card p-4">
              <p className="flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                <Clock className="size-4" /> {t("Your turn, about", "আপনার সময়, আনুমানিক")}
              </p>
              <p className="font-display text-3xl font-bold text-primary-deep" data-testid="my-range">
                {range(est.low, est.high, lang)}
              </p>
              <p className="mt-1 text-muted-foreground">{t(`${est.ahead} before you`, `আপনার আগে ${n(est.ahead)} জন`)}</p>
            </div>
            <div className="mt-3 flex items-center gap-3 rounded-2xl bg-coral-soft p-4 text-coral-foreground">
              <Home className="size-7 shrink-0" />
              <p className="text-xl font-bold" data-testid="leave-at">
                {est.leaveAt <= now ? t("Leave home now", "এখনই বাসা থেকে বের হোন") : t(`Leave home at ${clock(est.leaveAt)}`, `${clock(est.leaveAt, "bn")}-এ বাসা থেকে বের হোন`)}
              </p>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              <span className="font-semibold text-primary">{t("Queue Agent:", "কিউ এজেন্ট:")}</span> {estimateReason(stats, est.ahead, lang)}
            </p>
          </div>
        ) : (
          <p className="mt-4 text-muted-foreground">{t("Time estimates are switched off by the admin. Your place in the queue is still live.", "অ্যাডমিন সময়ের হিসাব বন্ধ রেখেছেন। সিরিয়ালের অবস্থান এখনও লাইভ।")}</p>
        )}
        {entry.status === "waiting" ? (
          <div className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-muted/60 p-3">
            <p className="min-w-0 text-sm">
              {t("Travel time from home:", "বাসা থেকে যেতে সময়:")} <span className="font-semibold">{t(`${travel} minutes`, `${n(travel)} মিনিট`)}</span>
            </p>
            <div className="flex shrink-0 gap-2">
              <Button variant="outline" size="icon-lg" aria-label={t("5 minutes less travel time", "যাতায়াত ৫ মিনিট কম")} disabled={travel <= 5 || busy != null} onClick={() => void run("travel", () => setTravelMin(ctx, travel - 5))}>
                <Minus />
              </Button>
              <Button variant="outline" size="icon-lg" aria-label={t("5 minutes more travel time", "যাতায়াত ৫ মিনিট বেশি")} disabled={travel >= 90 || busy != null} onClick={() => void run("travel", () => setTravelMin(ctx, travel + 5))}>
                <Plus />
              </Button>
            </div>
          </div>
        ) : null}
      </>
    );
  }

  return (
    <Panel
      title={entry.lane === "report" ? t("Report lane, tonight", "রিপোর্ট লেন, আজ রাতে") : t("Live queue", "লাইভ সিরিয়াল")}
      icon={<Radio />}
      action={<Chip tone="teal">{lang === "bn" ? doctor?.name_bn : doctor?.name}</Chip>}
    >
      {!mine ? <p className="mb-3 text-muted-foreground">{t(`Booked for ${who}`, `${who}-এর জন্য নেওয়া`)}</p> : null}
      {body}
      {entry.status !== "serving" ? (
        <Button variant="outline" className="mt-4 w-full" disabled={busy != null} onClick={() => void run("cancel", () => cancelEntry(ctx, entry, "patient"), t("Serial cancelled", "সিরিয়াল বাতিল হয়েছে"))}>
          {t("Cancel my serial", "আমার সিরিয়াল বাতিল করুন")}
        </Button>
      ) : null}
    </Panel>
  );
}

function FollowupForm({ ctx, f, who }: { ctx: Ctx; f: Tables<"followups">; who: string }) {
  const { t } = useI18n();
  const { run, busy } = useAct();
  const ask = useServerFn(runFollowupAgent);
  const [feeling, setFeeling] = useState<"better" | "same" | "worse" | null>(null);
  const [problem, setProblem] = useState("");
  const [taking, setTaking] = useState<boolean | null>(null);
  const emergency = findEmergency(problem) != null;
  const agentOn = ctx.core.agents.find((a) => a.id === "followup")?.enabled ?? false;

  const submit = () =>
    run(
      "followup",
      async () => {
        if (feeling == null || taking == null) return;
        const answers = { feeling, newProblem: problem.trim(), taking };
        const liveResult = agentOn ? await orSlowFallback(ask({ data: { ...answers, visitReason: f.visit_reason } })) : null;
        const suggestion: Suggestion = liveResult && liveResult.ok ? { text: liveResult.text, reason: liveResult.reason, confidence: liveResult.confidence, source: "ai" } : ruleFollowup(answers);
        await answerFollowup(ctx, f, answers, suggestion);
      },
      t("Thank you. Your answers were sent to the doctor.", "ধন্যবাদ। আপনার উত্তর ডাক্তারের কাছে পাঠানো হয়েছে।"),
    );

  const choice = (active: boolean) => `h-14 rounded-xl border-2 text-lg font-semibold transition-colors ${active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-secondary"}`;

  return (
    <Panel title={t("7 days since your visit: 3 questions", "ভিজিটের ৭ দিন হলো: ৩টি প্রশ্ন")} icon={<MessageCircleHeart />}>
      <p className="text-muted-foreground">
        {who} · {f.visit_reason} · Dr. Farhana Rahman
      </p>
      <fieldset className="mt-4">
        <legend className="text-lg font-semibold">{t("1. How do you feel now?", "১. এখন কেমন আছেন?")}</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(
            [
              ["better", t("Better", "ভালো")],
              ["same", t("Same", "একই রকম")],
              ["worse", t("Worse", "খারাপ")],
            ] as const
          ).map(([value, text]) => (
            <button key={value} type="button" aria-pressed={feeling === value} className={choice(feeling === value)} onClick={() => setFeeling(value)}>
              {text}
            </button>
          ))}
        </div>
      </fieldset>
      <div className="mt-5">
        <Label htmlFor={`problem-${f.id}`} className="text-lg font-semibold">
          {t("2. Any new problem? (leave empty if none)", "২. নতুন কোনো সমস্যা? (না থাকলে খালি রাখুন)")}
        </Label>
        <Textarea id={`problem-${f.id}`} value={problem} onChange={(e) => setProblem(e.target.value)} rows={2} className="mt-2 text-base" placeholder={t("In your own words", "নিজের ভাষায় লিখুন")} />
      </div>
      {emergency ? (
        <div className="mt-3">
          <EmergencyBanner />
        </div>
      ) : null}
      <fieldset className="mt-5">
        <legend className="text-lg font-semibold">{t("3. Are you taking the medicine?", "৩. ওষুধ খাচ্ছেন?")}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" aria-pressed={taking === true} className={choice(taking === true)} onClick={() => setTaking(true)}>
            {t("Yes", "হ্যাঁ")}
          </button>
          <button type="button" aria-pressed={taking === false} className={choice(taking === false)} onClick={() => setTaking(false)}>
            {t("No", "না")}
          </button>
        </div>
      </fieldset>
      <Button size="xl" className="mt-5 w-full" disabled={feeling == null || taking == null || emergency || busy != null} onClick={() => void submit()}>
        {busy === "followup" ? <Loader2 className="animate-spin" /> : null} {t("Send my answers to the doctor", "ডাক্তারের কাছে উত্তর পাঠান")}
      </Button>
    </Panel>
  );
}

function BookingPanel({ ctx, family, draft, setDraft }: { ctx: Ctx; family: Tables<"patients">[]; draft: string; setDraft: (v: string) => void }) {
  const { core } = ctx;
  const { t, lang, n } = useI18n();
  const { run, busy } = useAct();
  const intake = useServerFn(runIntakeAgent);
  const [who, setWho] = useState(core.state.me_patient_id);
  const [doctorId, setDoctorId] = useState("d1");
  const [blocked, setBlocked] = useState(false);
  const emergency = blocked || findEmergency(draft) != null;
  const doctor = doctorOf(core, doctorId);
  const chamber = core.chambers.find((c) => c.id === doctor?.chamber_id);
  const session = core.sessions.find((s) => s.doctor_id === doctorId);
  const person = family.find((p) => p.id === who);
  const full = (doctor?.next_free_in_days ?? 0) > 1;
  const approved = chamber?.status === "approved";
  const hasSerial = session ? core.queue.some((e) => e.session_id === session.id && e.patient_id === who && ["waiting", "serving", "skipped"].includes(e.status)) : false;
  const onWaitlist = core.waitlist.some((w) => w.doctor_id === doctorId && w.patient_id === who && ["waiting", "offered"].includes(w.status));
  const intakeOn = core.agents.find((a) => a.id === "intake")?.enabled ?? false;
  const words = draft.trim();

  const book = () =>
    run(
      "book",
      async () => {
        if (!session || !person || !doctor) return;
        if (full) {
          await joinWaitlist(ctx, { doctorId, patientId: who, complaint: words });
        } else {
          const liveResult = intakeOn ? await orSlowFallback(intake({ data: { text: words, age: person.age } })) : null;
          if (liveResult && !liveResult.ok && liveResult.why === "emergency") {
            setBlocked(true);
            throw new Error(t("This may be an emergency. The serial was not booked.", "এটি জরুরি অবস্থা হতে পারে। সিরিয়াল নেওয়া হয়নি।"));
          }
          const suggestion: Suggestion = liveResult && liveResult.ok ? { text: liveResult.text, reason: liveResult.reason, confidence: liveResult.confidence, source: "ai" } : ruleIntake(words);
          await bookSerial(ctx, { sessionId: session.id, patientId: who, complaint: words, suggestion });
          await remember(ctx, "past_record", `Booked a serial with ${doctor.name} for ${person.name}`);
        }
        setDraft("");
      },
      full ? t("You are on the waitlist", "আপনি ওয়েটলিস্টে আছেন") : t("Serial booked. It is at the top of this screen.", "সিরিয়াল নেওয়া হয়েছে। স্ক্রিনের উপরে দেখুন।"),
    );

  return (
    <Panel id="book" title={t("Book a serial", "সিরিয়াল নিন")} icon={<CalendarPlus />}>
      <fieldset>
        <legend className="font-semibold">{t("Who is the patient?", "রোগী কে?")}</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          {family.map((p) => (
            <button key={p.id} type="button" aria-pressed={who === p.id} onClick={() => setWho(p.id)} className={`rounded-xl border-2 p-3 text-left transition-colors ${who === p.id ? "border-primary bg-secondary" : "border-border bg-card hover:bg-secondary/60"}`}>
              <span className="block font-semibold">{lang === "bn" ? p.name_bn : p.name}</span>
              <span className="block text-sm text-muted-foreground">{p.id === core.state.me_patient_id ? t("Myself", "আমি নিজে") : t("Family member", "পরিবারের সদস্য")} · {t(`${p.age} years`, `${n(p.age)} বছর`)}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="mt-5">
        <legend className="font-semibold">{t("Which doctor?", "কোন ডাক্তার?")}</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {core.doctors.map((d) => {
            const c = core.chambers.find((x) => x.id === d.chamber_id);
            return (
              <button key={d.id} type="button" aria-pressed={doctorId === d.id} onClick={() => setDoctorId(d.id)} className={`rounded-xl border-2 p-3 text-left transition-colors ${doctorId === d.id ? "border-primary bg-secondary" : "border-border bg-card hover:bg-secondary/60"}`}>
                <span className="block font-semibold">{lang === "bn" ? d.name_bn : d.name}</span>
                <span className="block text-sm text-muted-foreground">{lang === "bn" ? d.specialty_bn : d.specialty} · {taka(d.fee_bdt, lang)}</span>
                <span className="block text-sm text-muted-foreground">{lang === "bn" ? c?.name_bn : c?.name}</span>
                <span className="mt-1.5 block">
                  {c?.status !== "approved" ? <Chip tone="coral">{t("Chamber awaiting approval", "চেম্বার অনুমোদনের অপেক্ষায়")}</Chip> : d.next_free_in_days > 1 ? <Chip tone="coral">{t(`No free serial for ${d.next_free_in_days} days`, `${n(d.next_free_in_days)} দিন কোনো সিরিয়াল খালি নেই`)}</Chip> : <Chip tone="teal">{t("Free serial tomorrow", "আগামীকাল সিরিয়াল খালি")}</Chip>}
                </span>
              </button>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-5">
        <Label htmlFor="complaint" className="font-semibold">
          {t("What is the problem? Write in your own words.", "সমস্যা কী? নিজের ভাষায় লিখুন।")}
        </Label>
        <Textarea
          id="complaint"
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            setBlocked(false);
          }}
          rows={3}
          className="mt-2 text-base"
          placeholder={t("Example: 3 din dhore jor ar kashi", "যেমন: ৩ দিন ধরে জ্বর আর কাশি")}
        />
        <p className="mt-1 text-sm text-muted-foreground">{t("The Intake Agent turns this into a short note for the doctor. The assistant checks it first. It never diagnoses.", "ইনটেক এজেন্ট এটিকে ডাক্তারের জন্য ছোট নোট বানায়। সহকারী আগে তা যাচাই করেন। এটি কখনও রোগ নির্ণয় করে না।")}</p>
      </div>
      {emergency ? (
        <div className="mt-4">
          <EmergencyBanner />
        </div>
      ) : null}
      {!emergency ? (
        <div className="mt-4">
          {!approved ? (
            <p className="rounded-2xl bg-muted p-4 text-muted-foreground">{t("This chamber is waiting for the platform admin's approval, so it cannot take serials yet.", "এই চেম্বার প্ল্যাটফর্ম অ্যাডমিনের অনুমোদনের অপেক্ষায়, তাই এখনও সিরিয়াল নিতে পারে না।")}</p>
          ) : hasSerial || onWaitlist ? (
            <p className="rounded-2xl bg-muted p-4 text-muted-foreground">{hasSerial ? t("This patient already has a serial with this doctor.", "এই রোগীর এই ডাক্তারের কাছে আগে থেকেই সিরিয়াল আছে।") : t("This patient is already on this doctor's waitlist.", "এই রোগী আগে থেকেই এই ডাক্তারের ওয়েটলিস্টে আছেন।")}</p>
          ) : (
            <>
              {full ? <p className="mb-3 text-muted-foreground">{t("This doctor is full. Join the waitlist and the chamber will offer you a serial when someone cancels. It is free.", "এই ডাক্তারের সিরিয়াল পূর্ণ। ওয়েটলিস্টে যোগ দিন, কেউ বাতিল করলে চেম্বার আপনাকে সিরিয়াল অফার করবে। এটি বিনামূল্যে।")}</p> : null}
              <Button size="xl" className="w-full" disabled={words.length < 3 || busy != null} onClick={() => void book()}>
                {busy === "book" ? <Loader2 className="animate-spin" /> : null}
                {full ? t("Join waitlist", "ওয়েটলিস্টে যোগ দিন") : t("Book serial for tomorrow", "আগামীকালের সিরিয়াল নিন")}
              </Button>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                {t(`Fee ${taka(doctor?.fee_bdt ?? 0)} is paid at the chamber. Mobile payment:`, `ফি ${taka(doctor?.fee_bdt ?? 0, "bn")} চেম্বারে দিতে হবে। মোবাইল পেমেন্ট:`)} <SandboxBadge />
              </p>
            </>
          )}
        </div>
      ) : null}
    </Panel>
  );
}

function ReportPanel({ ctx, family }: { ctx: Ctx; family: Tables<"patients">[] }) {
  const { core } = ctx;
  const { t, lang } = useI18n();
  const { run, busy } = useAct();
  const [who, setWho] = useState(core.state.me_patient_id);
  const [note, setNote] = useState("");
  const session = core.sessions.find((s) => s.id === "s1");
  const inLane = core.queue.some((e) => e.lane === "report" && e.patient_id === who && ["waiting", "serving"].includes(e.status));
  return (
    <Panel id="report" title={t("My reports are ready", "আমার রিপোর্ট তৈরি")} icon={<FileCheck2 />}>
      <p className="text-muted-foreground">
        {t(`Show them tonight in the short report lane. Dr. Farhana Rahman leaves at ${clock(session?.ends_min ?? 165)}.`, `আজ রাতেই ছোট রিপোর্ট লেনে দেখান। ডা. ফারহানা রহমান ${clock(session?.ends_min ?? 165, "bn")}-এ চলে যাবেন।`)}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        {family.map((p) => (
          <button key={p.id} type="button" aria-pressed={who === p.id} onClick={() => setWho(p.id)} className={`rounded-xl border-2 p-3 text-left font-semibold transition-colors ${who === p.id ? "border-primary bg-secondary" : "border-border bg-card hover:bg-secondary/60"}`}>
            {lang === "bn" ? p.name_bn : p.name}
          </button>
        ))}
      </div>
      {inLane ? (
        <p className="mt-3 rounded-2xl bg-muted p-4 text-muted-foreground">{t("This patient is already in tonight's report lane.", "এই রোগী আগে থেকেই আজকের রিপোর্ট লেনে আছেন।")}</p>
      ) : (
        <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div>
            <Label htmlFor="report-note" className="sr-only">
              {t("Which reports?", "কোন রিপোর্ট?")}
            </Label>
            <Input id="report-note" value={note} onChange={(e) => setNote(e.target.value)} className="h-13 text-base" placeholder={t("Which reports? Example: blood test", "কোন রিপোর্ট? যেমন: রক্ত পরীক্ষা")} />
          </div>
          <Button
            size="xl"
            disabled={note.trim().length < 3 || busy != null}
            onClick={() =>
              void run(
                "report",
                async () => {
                  await joinReportLane(ctx, { patientId: who, note: note.trim() });
                  setNote("");
                },
                t("You are in the report lane", "আপনি রিপোর্ট লেনে আছেন"),
              )
            }
          >
            {t("Join report lane", "রিপোর্ট লেনে যোগ দিন")}
          </Button>
        </div>
      )}
    </Panel>
  );
}
