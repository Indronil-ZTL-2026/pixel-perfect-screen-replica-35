import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CalendarClock, ClipboardList, FileCheck2, HeartPulse, ListOrdered, MessageCircleHeart, ShieldCheck, Stethoscope, UserRound, UsersRound } from "lucide-react";

import { PhoneMock } from "@/components/site/PhoneMock";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

const SHARE_IMAGE = "__SHARE_IMAGE__";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Niramoy (নিরাময়) — know your real turn at the doctor's chamber" },
      { name: "description", content: "Patients in small towns of Bangladesh wait hours on a guessed time. Niramoy shows the live serial, an honest time range and when to leave home." },
      { property: "og:title", content: "Niramoy (নিরাময়) — know your real turn at the doctor's chamber" },
      { property: "og:description", content: "Live serial, smart waitlist, report fast lane and 7-day follow-up for doctors' chambers in small towns of Bangladesh." },
      { property: "og:type", content: "website" },
      { property: "og:image", content: SHARE_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: SHARE_IMAGE },
    ],
  }),
  component: Home,
});

function Home() {
  const { t, n } = useI18n();

  const story = [
    { icon: CalendarClock, title: t("No serial for four days", "চার দিন সিরিয়াল নেই"), pain: t("Rahima's own doctor is full until Thursday.", "রহিমার নিজের ডাক্তারের বৃহস্পতিবার পর্যন্ত সিরিয়াল নেই।"), fix: t("She joins the waitlist and gets a cancelled serial the same evening.", "তিনি ওয়েটলিস্টে যোগ দেন, বাতিল হওয়া সিরিয়াল সেই সন্ধ্যায়ই পান।") },
    { icon: ListOrdered, title: t("“Come at 8”, seen at 10", "“৮টায় আসুন”, দেখা ১০টায়"), pain: t("The time is a guess, so she waits two hours on a bench.", "সময়টা আন্দাজ, তাই দুই ঘণ্টা বেঞ্চে বসে থাকা।"), fix: t("Her phone shows the live serial and when to leave home.", "ফোনে লাইভ সিরিয়াল আর কখন বাসা থেকে বের হবেন তা দেখায়।") },
    { icon: FileCheck2, title: t("Reports ready, doctor gone", "রিপোর্ট তৈরি, ডাক্তার চলে গেছেন"), pain: t("The tests finish after the doctor has left. A second day is lost.", "ডাক্তার যাওয়ার পর রিপোর্ট আসে। আরেকটি দিন নষ্ট।"), fix: t("A short report lane the same evening, with a warning before the doctor leaves.", "একই সন্ধ্যায় ছোট রিপোর্ট লেন, ডাক্তার যাওয়ার আগে সতর্কবার্তা।") },
    { icon: MessageCircleHeart, title: t("Day 7: still not better", "৭ম দিন: এখনও ভালো হননি"), pain: t("Going back to the city costs her family a day's income.", "আবার শহরে যেতে পরিবারের এক দিনের আয় চলে যায়।"), fix: t("Three questions on her phone. The doctor replies: continue, call me, or come back.", "ফোনে তিনটি প্রশ্ন। ডাক্তার জানান: চালিয়ে যান, ফোন করুন, অথবা আসুন।") },
  ];

  const users = [
    { icon: UserRound, title: t("Patients and families", "রোগী ও পরিবার"), text: t("See the real turn on a simple phone, in Bangla or English. Book for a parent or a child.", "সাধারণ ফোনে, বাংলা বা ইংরেজিতে আসল সময় দেখুন। বাবা-মা বা সন্তানের জন্য বুক করুন।") },
    { icon: ClipboardList, title: t("Chamber assistants", "চেম্বার সহকারী"), text: t("One screen for tonight: queue, waitlist, report lane and the doctor's status.", "আজ রাতের জন্য এক স্ক্রিন: সিরিয়াল, ওয়েটলিস্ট, রিপোর্ট লেন ও ডাক্তারের অবস্থা।") },
    { icon: Stethoscope, title: t("Doctors", "ডাক্তার"), text: t("A two-line summary before each patient and a follow-up list with “worse” on top.", "প্রতি রোগীর আগে দুই লাইনের সারাংশ, আর “খারাপ” উত্তর সবার উপরে।") },
    { icon: ShieldCheck, title: t("Platform admins", "প্ল্যাটফর্ম অ্যাডমিন"), text: t("Approve chambers, switch AI agents on or off and read every AI decision.", "চেম্বার অনুমোদন, এআই এজেন্ট চালু-বন্ধ এবং প্রতিটি এআই সিদ্ধান্ত দেখা।") },
  ];

  const steps = [
    { title: t("Book or join the waitlist", "সিরিয়াল নিন বা ওয়েটলিস্টে যোগ দিন"), text: t("Choose your own doctor and write the problem in your own words.", "নিজের ডাক্তার বেছে নিন, সমস্যা নিজের ভাষায় লিখুন।") },
    { title: t("Watch your live turn", "লাইভ সিরিয়াল দেখুন"), text: t("The time range moves whenever the assistant taps Next, Skip, No-show or Doctor is late.", "সহকারী Next, Skip, No-show বা ডাক্তার দেরি চাপলেই সময় বদলে যায়।") },
    { title: t("Reports and day 7 from home", "রিপোর্ট ও ৭ম দিন, ঘরে বসেই"), text: t("Show reports in the fast lane tonight, then answer three questions a week later.", "আজ রাতেই ফাস্ট লেনে রিপোর্ট দেখান, এক সপ্তাহ পরে তিনটি প্রশ্নের উত্তর দিন।") },
  ];

  return (
    <div className="min-h-screen">
      <SiteHeader showLang />
      <main>
        <section className="bg-hero text-primary-foreground">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:grid-cols-[1.15fr_1fr] md:py-20">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full bg-primary-foreground/15 px-3 py-1 text-sm font-semibold">
                <HeartPulse className="size-4" /> {t("For doctors' chambers in small towns of Bangladesh", "বাংলাদেশের ছোট শহরের ডাক্তারের চেম্বারের জন্য")}
              </p>
              <h1 className="mt-5 text-4xl font-bold md:text-6xl">
                {t("“Come at 8.” Seen at 10.", "“৮টায় আসুন।” দেখা হলো ১০টায়।")}
                <span className="mt-2 block text-coral">{t("Niramoy shows the real turn.", "নিরাময় দেখায় আসল সময়।")}</span>
              </h1>
              <p className="mt-5 max-w-xl text-lg text-primary-foreground/85">
                {t(
                  "A live serial for the patient, one calm screen for the chamber assistant, and short summaries for the doctor. Waitlist, report fast lane and 7-day follow-up included.",
                  "রোগীর জন্য লাইভ সিরিয়াল, সহকারীর জন্য এক শান্ত স্ক্রিন, ডাক্তারের জন্য ছোট সারাংশ। সাথে ওয়েটলিস্ট, রিপোর্ট ফাস্ট লেন ও ৭ দিনের ফলো-আপ।",
                )}
              </p>
              <div className="mt-8 grid gap-3 sm:grid-cols-2 sm:max-w-lg">
                <Button asChild size="xl" variant="coral">
                  <Link to="/demo-user">
                    <UsersRound /> {t("Try as User", "ব্যবহারকারী হিসেবে দেখুন")}
                  </Link>
                </Button>
                <Button asChild size="xl" variant="outline" className="border-primary-foreground/40 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground">
                  <Link to="/demo-admin">
                    <ShieldCheck /> {t("Try as Admin", "অ্যাডমিন হিসেবে দেখুন")}
                  </Link>
                </Button>
              </div>
              <p className="mt-4 text-sm text-primary-foreground/75">{t("One click. No email, no password. Invented patients only.", "এক ক্লিক। ইমেইল বা পাসওয়ার্ড লাগবে না। সব রোগী কাল্পনিক।")}</p>
            </div>
            <PhoneMock />
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-bold text-primary-deep md:text-4xl">{t("Rahima's week, and what changes", "রহিমার এক সপ্তাহ, আর যা বদলায়")}</h2>
          <p className="mt-3 max-w-3xl text-lg text-muted-foreground">
            {t(
              "Rahima lives in a village outside Barishal. Each of these four moments costs her family time and money. Niramoy fixes them one by one.",
              "রহিমা বরিশালের বাইরের এক গ্রামে থাকেন। এই চারটি মুহূর্তের প্রতিটিতে তাঁর পরিবারের সময় ও টাকা নষ্ট হয়। নিরাময় একে একে সেগুলো ঠিক করে।",
            )}
          </p>
          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {story.map((item, i) => (
              <li key={item.title} className="rounded-3xl border border-border bg-card p-6 shadow-soft">
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-primary">
                    <item.icon className="size-6" />
                  </span>
                  <h3 className="text-xl font-bold text-primary-deep">
                    <span className="mr-1.5 text-muted-foreground">{n(i + 1)}.</span>
                    {item.title}
                  </h3>
                </div>
                <p className="mt-4 text-muted-foreground">{item.pain}</p>
                <p className="mt-3 flex gap-2 rounded-2xl bg-secondary p-3 font-medium text-secondary-foreground">
                  <ArrowRight className="mt-0.5 size-5 shrink-0 text-primary" /> {item.fix}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section className="bg-secondary/60">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 md:grid-cols-2">
            <div>
              <h2 className="text-3xl font-bold text-primary-deep md:text-4xl">{t("The live queue, with tonight's sample evening", "লাইভ সিরিয়াল, আজকের নমুনা সন্ধ্যা দিয়ে")}</h2>
              <p className="mt-3 text-lg text-muted-foreground">
                {t(
                  "It is 8:00 PM at Sadar Road Chamber. Dr. Farhana Rahman started 20 minutes late and one patient did not come. Serial 15 sees exactly this:",
                  "সদর রোড চেম্বারে রাত ৮টা। ডা. ফারহানা রহমান ২০ মিনিট দেরিতে শুরু করেছেন, একজন রোগী আসেননি। ১৫ নম্বর সিরিয়াল ঠিক এটাই দেখেন:",
                )}
              </p>
              <dl className="mt-6 grid grid-cols-2 gap-3">
                {[
                  { k: t("Now serving", "এখন চলছে"), v: n(11) },
                  { k: t("You are", "আপনি"), v: n(15) },
                  { k: t("Your turn, about", "আনুমানিক সময়"), v: t("8:19 – 8:27 PM", "রাত ৮:১৯ – ৮:২৭") },
                  { k: t("Leave home at", "বাসা থেকে বের হোন"), v: t("8:04 PM", "রাত ৮:০৪") },
                ].map((row) => (
                  <div key={row.k} className="rounded-2xl border border-border bg-card p-4 shadow-soft">
                    <dt className="text-sm text-muted-foreground">{row.k}</dt>
                    <dd className="mt-1 font-display text-2xl font-bold text-primary-deep">{row.v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-5 text-muted-foreground">
                {t(
                  "When the assistant taps Next, Doctor is late, Skip or No-show, every estimate on every patient's phone updates at once.",
                  "সহকারী Next, ডাক্তার দেরি, Skip বা No-show চাপলে প্রতিটি রোগীর ফোনে সময় সাথে সাথে বদলে যায়।",
                )}
              </p>
              <Button asChild size="xl" className="mt-6">
                <Link to="/demo-user">
                  {t("Open the live queue", "লাইভ সিরিয়াল খুলুন")} <ArrowRight />
                </Link>
              </Button>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {users.map((u) => (
                <div key={u.title} className="rounded-3xl border border-border bg-card p-5 shadow-soft">
                  <u.icon className="size-7 text-primary" />
                  <h3 className="mt-3 text-lg font-bold text-primary-deep">{u.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{u.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-bold text-primary-deep md:text-4xl">{t("How it works, in 3 steps", "কীভাবে কাজ করে, ৩ ধাপে")}</h2>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {steps.map((step, i) => (
              <li key={step.title} className="rounded-3xl border border-border bg-card p-6 shadow-soft">
                <span className="flex size-12 items-center justify-center rounded-full bg-primary font-display text-xl font-bold text-primary-foreground">{n(i + 1)}</span>
                <h3 className="mt-4 text-xl font-bold text-primary-deep">{step.title}</h3>
                <p className="mt-2 text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-10 grid gap-4 rounded-3xl bg-coral-soft p-6 md:grid-cols-[1fr_auto] md:items-center">
            <p className="text-lg font-medium text-coral-foreground">
              {t(
                "AI helps with summaries and estimates, but it never diagnoses, never prescribes and never changes a medicine. A doctor or assistant approves every AI suggestion. In an emergency, go to the nearest hospital or call 999.",
                "এআই সারাংশ ও সময়ের হিসাবে সাহায্য করে, কিন্তু কখনও রোগ নির্ণয় করে না, ওষুধ দেয় না, ওষুধ বদলায় না। প্রতিটি এআই পরামর্শ ডাক্তার বা সহকারী অনুমোদন করেন। জরুরি অবস্থায় কাছের হাসপাতালে যান বা ৯৯৯-এ কল করুন।",
              )}
            </p>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1">
              <Button asChild size="xl">
                <Link to="/demo-user">{t("Try as User", "ব্যবহারকারী হিসেবে দেখুন")}</Link>
              </Button>
              <Button asChild size="xl" variant="outline">
                <Link to="/demo-admin">{t("Try as Admin", "অ্যাডমিন হিসেবে দেখুন")}</Link>
              </Button>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
