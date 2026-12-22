import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Loader2, Search } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { supabase } from "@/integrations/supabase/client";
import { logKnowledge, useAct, type Ctx } from "@/lib/actions";
import { runKnowledgeAgent } from "@/lib/ai.functions";
import { useI18n } from "@/lib/i18n";
import { kbSearch, ruleKbAnswer } from "@/lib/rules";
import { findEmergency, looksLikeSymptom } from "@/lib/safety";

import { AiLabel, EmergencyBanner, orSlowFallback, Panel } from "./shared";

type Result =
  | { kind: "emergency" }
  | { kind: "symptom"; words: string }
  | { kind: "answer"; text: string; docTitle: string; source: "ai" | "demo_logic"; reason: string }
  | { kind: "unknown"; source: "ai" | "demo_logic" };

export function KnowledgeAsk({ ctx, onBook }: { ctx: Ctx; onBook: (words: string) => void }) {
  const { t } = useI18n();
  const ask = useServerFn(runKnowledgeAgent);
  const { run } = useAct();
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const docs = useQuery({
    queryKey: ["kb-docs-enabled"],
    queryFn: async () => {
      const res = await supabase.from("kb_docs").select("id, title, title_bn, body, tags").eq("enabled", true).order("id");
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
  });
  const agentOn = ctx.core.agents.find((a) => a.id === "knowledge")?.enabled ?? false;

  const submit = async (text: string) => {
    const q = text.trim();
    if (q.length < 2) return;
    setQuestion(q);
    if (findEmergency(q)) {
      setResult({ kind: "emergency" });
      return;
    }
    if (looksLikeSymptom(q)) {
      setResult({ kind: "symptom", words: q });
      return;
    }
    setLoading(true);
    setResult(null);
    try {
      const live = agentOn ? await orSlowFallback(ask({ data: { question: q } })) : null;
      let next: Result;
      let confidence = 0.6;
      let docId: string | null = null;
      if (live && !live.ok && live.why === "emergency") {
        next = { kind: "emergency" };
      } else if (live && live.ok) {
        confidence = live.confidence;
        docId = live.docId;
        next = live.known && live.docTitle ? { kind: "answer", text: live.text, docTitle: live.docTitle, source: "ai", reason: `Answered from the document "${live.docTitle}".` } : { kind: "unknown", source: "ai" };
      } else {
        const best = kbSearch(q, docs.data ?? [])[0];
        if (best) {
          const s = ruleKbAnswer(best.doc);
          docId = best.doc.id;
          next = { kind: "answer", text: s.text, docTitle: best.doc.title, source: "demo_logic", reason: s.reason };
        } else {
          next = { kind: "unknown", source: "demo_logic" };
        }
      }
      setResult(next);
      if (next.kind === "answer" || next.kind === "unknown") {
        const answered = next;
        void run("kb-log", () =>
          logKnowledge(ctx, {
            question: q,
            answer: answered.kind === "answer" ? answered.text : "No matching document. Said it does not know and offered next steps.",
            reason: answered.kind === "answer" ? answered.reason : "No knowledge base document matched the question.",
            confidence,
            source: answered.source,
            docId,
          }),
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const samples = [t("What is the doctor's fee?", "ডাক্তারের ফি কত টাকা?"), "report dekhabo kivabe?", t("What should I bring?", "সাথে কী আনতে হবে?")];

  return (
    <Panel id="ask" title={t("Ask Niramoy", "নিরাময়কে জিজ্ঞাসা করুন")} icon={<BookOpen />}>
      <p className="text-muted-foreground">{t("Questions about serials, fees, reports and the chamber. Bangla, Banglish or English.", "সিরিয়াল, ফি, রিপোর্ট ও চেম্বার নিয়ে প্রশ্ন করুন। বাংলা, বাংলিশ বা ইংরেজিতে।")}</p>
      <form
        className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]"
        onSubmit={(e) => {
          e.preventDefault();
          void submit(question);
        }}
      >
        <label htmlFor="kb-question" className="sr-only">
          {t("Your question", "আপনার প্রশ্ন")}
        </label>
        <Input id="kb-question" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("Type your question", "আপনার প্রশ্ন লিখুন")} className="h-13 text-base" />
        <Button type="submit" size="xl" disabled={loading || question.trim().length < 2}>
          {loading ? <Loader2 className="animate-spin" /> : <Search />} {t("Ask", "জিজ্ঞাসা করুন")}
        </Button>
      </form>
      <div className="mt-3 flex flex-wrap gap-2">
        {samples.map((s) => (
          <button key={s} type="button" onClick={() => void submit(s)} className="rounded-full border border-border bg-secondary px-3 py-1.5 text-sm font-medium text-secondary-foreground hover:bg-accent">
            {s}
          </button>
        ))}
      </div>
      <div className="mt-4" aria-live="polite">
        {loading ? <p className="text-muted-foreground">{t("Looking in the knowledge base…", "নলেজ বেসে খোঁজা হচ্ছে…")}</p> : null}
        {result?.kind === "emergency" ? <EmergencyBanner /> : null}
        {result?.kind === "symptom" ? (
          <div className="rounded-2xl border border-border bg-secondary/60 p-4">
            <p className="text-base">{t("That sounds like a health problem, not a question about the service. Niramoy cannot give medical advice. A doctor should hear this.", "এটি সেবা নিয়ে প্রশ্ন নয়, একটি স্বাস্থ্য সমস্যা বলে মনে হচ্ছে। নিরাময় চিকিৎসা পরামর্শ দিতে পারে না। একজন ডাক্তারের এটি শোনা দরকার।")}</p>
            <Button size="xl" className="mt-3" onClick={() => onBook(result.words)}>
              {t("Book a serial", "সিরিয়াল নিন")}
            </Button>
          </div>
        ) : null}
        {result?.kind === "answer" ? (
          <div className="rounded-2xl border border-primary/25 bg-secondary/50 p-4">
            <AiLabel source={result.source} />
            <p className="mt-2 text-base">{result.text}</p>
            <p className="mt-2 flex items-center gap-1.5 text-sm text-muted-foreground">
              <BookOpen className="size-4" /> {t("Document used:", "ব্যবহৃত ডকুমেন্ট:")} <span className="font-semibold text-foreground">{result.docTitle}</span>
            </p>
          </div>
        ) : null}
        {result?.kind === "unknown" ? (
          <div className="rounded-2xl border border-border bg-muted/60 p-4">
            <AiLabel source={result.source} />
            <p className="mt-2 text-base">{t("I do not know. Nothing in the knowledge base answers this.", "আমি জানি না। নলেজ বেসে এর উত্তর নেই।")}</p>
            <p className="mt-1 text-sm text-muted-foreground">{t("Next step: ask the chamber assistant, Shahin Alam, on 017*****238, or book a serial to speak to the doctor.", "পরবর্তী ধাপ: চেম্বার সহকারী শাহীন আলমকে 017*****238 নম্বরে জিজ্ঞাসা করুন, অথবা ডাক্তারের সাথে কথা বলতে সিরিয়াল নিন।")}</p>
            <Button variant="outline" className="mt-3" onClick={() => onBook("")}>
              {t("Book a serial", "সিরিয়াল নিন")}
            </Button>
          </div>
        ) : null}
      </div>
    </Panel>
  );
}
