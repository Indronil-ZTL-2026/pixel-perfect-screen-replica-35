import { BellRing, Clock, Home, Stethoscope } from "lucide-react";

import { useI18n } from "@/lib/i18n";

/** A phone showing the patient's live queue card with the sample evening's numbers. */
export function PhoneMock() {
  const { t, n } = useI18n();
  const dots = [9, 10, 11, 12, 13, 14, 15];
  return (
    <div className="relative mx-auto w-full max-w-[330px]" role="img" aria-label={t("Phone showing the live queue: now serving 11, you are 15", "ফোনে লাইভ সিরিয়াল: এখন ১১, আপনি ১৫")}>
      <div className="absolute -inset-6 rounded-[3rem] bg-primary-glow/30 blur-2xl" aria-hidden="true" />
      <div className="relative rounded-[2.6rem] border-[10px] border-primary-deep bg-background p-4 shadow-lift">
        <div className="mx-auto mb-3 h-1.5 w-20 rounded-full bg-primary-deep/25" />
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5 font-semibold text-primary-deep">
            <Stethoscope className="size-4" /> {t("Dr. Farhana Rahman", "ডা. ফারহানা রহমান")}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5 font-semibold text-primary">
            <span className="size-2 rounded-full bg-coral animate-soft-pulse" /> {t("Live", "লাইভ")}
          </span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-secondary p-3 text-center animate-queue-pop">
            <p className="text-xs font-medium text-muted-foreground">{t("Now serving", "এখন চলছে")}</p>
            <p className="font-display text-5xl font-bold text-primary">{n(11)}</p>
          </div>
          <div className="rounded-2xl bg-primary p-3 text-center text-primary-foreground animate-queue-pop [animation-delay:120ms]">
            <p className="text-xs font-medium text-primary-foreground/80">{t("You are", "আপনি")}</p>
            <p className="font-display text-5xl font-bold">{n(15)}</p>
          </div>
        </div>
        <ol className="mt-3 flex items-center justify-between" aria-hidden="true">
          {dots.map((d) => (
            <li
              key={d}
              className={`flex size-8 items-center justify-center rounded-full text-xs font-bold ${
                d < 11 ? "bg-muted text-muted-foreground" : d === 11 ? "bg-coral text-primary-deep" : d === 15 ? "bg-primary text-primary-foreground" : "border border-border bg-card text-foreground"
              }`}
            >
              {n(d)}
            </li>
          ))}
        </ol>
        <div className="mt-3 rounded-2xl border border-border bg-card p-3 animate-queue-pop [animation-delay:240ms]">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Clock className="size-4" /> {t("Your turn, about", "আপনার সময়, আনুমানিক")}
          </p>
          <p className="font-display text-2xl font-bold text-primary-deep">{t("8:19 – 8:27 PM", "রাত ৮:১৯ – ৮:২৭")}</p>
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-2xl bg-coral-soft p-3 text-coral-foreground animate-queue-pop [animation-delay:360ms]">
          <Home className="size-5 shrink-0" />
          <p className="text-sm font-semibold">{t("Leave home at 8:04 PM", "রাত ৮:০৪-এ বাসা থেকে বের হোন")}</p>
        </div>
        <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
          <BellRing className="mt-0.5 size-3.5 shrink-0" />
          {t("A visit takes about 7 minutes tonight, 3 patients are before you.", "আজ একজন রোগী দেখতে গড়ে ৭ মিনিট লাগছে, আপনার আগে ৩ জন আছেন।")}
        </p>
      </div>
    </div>
  );
}
