import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { Brain, Download, Trash2 } from "lucide-react";
import { useState } from "react";

import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { deleteMemory, deleteMyData, exportMyData, logSimple, setConsent, useAct, type Ctx } from "@/lib/actions";
import { when } from "@/lib/format";
import { useI18n } from "@/lib/i18n";

import { EmptyState, Panel } from "./shared";

export function MemoryPanel({ ctx }: { ctx: Ctx }) {
  const { t, lang } = useI18n();
  const { run, busy } = useAct();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const me = ctx.core.state.me_patient_id;
  const consent = ctx.core.state.memory_consent;
  const memory = useQuery({
    queryKey: ["memory", me],
    queryFn: async () => {
      const res = await supabase.from("memory_items").select("*").eq("patient_id", me).order("at_min", { ascending: false });
      if (res.error) throw new Error(res.error.message);
      return res.data;
    },
  });

  const download = async () => {
    const data = await exportMyData(ctx.core);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "niramoy-my-data.json";
    a.click();
    URL.revokeObjectURL(url);
    await logSimple(ctx, "patient", "privacy", "Exported own data", "JSON file downloaded");
  };

  return (
    <Panel id="privacy" title={t("Privacy and AI memory", "গোপনীয়তা ও এআই মেমরি")} icon={<Brain />}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-2xl bg-secondary/60 p-4">
        <label htmlFor="consent" className="min-w-0">
          <span className="block font-semibold">{t("Let Niramoy remember my preferences and past visits", "নিরাময়কে আমার পছন্দ ও আগের ভিজিট মনে রাখতে দিন")}</span>
          <span className="block text-sm text-muted-foreground">{t("Switching this off deletes everything it remembers.", "এটি বন্ধ করলে মনে রাখা সব কিছু মুছে যাবে।")}</span>
        </label>
        <Switch id="consent" checked={consent} disabled={busy === "consent"} onCheckedChange={(on) => void run("consent", () => setConsent(ctx, on), on ? t("Consent saved", "সম্মতি সংরক্ষিত") : t("Consent withdrawn and memory deleted", "সম্মতি প্রত্যাহার, মেমরি মুছে ফেলা হয়েছে"))} />
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        <Button variant="outline" size="xl" onClick={() => setOpen(!open)} aria-expanded={open}>
          <Brain /> {t("See what AI remembers", "এআই কী মনে রাখে দেখুন")}
        </Button>
        <Button variant="outline" size="xl" disabled={busy === "memory" || (memory.data?.length ?? 0) === 0} onClick={() => void run("memory", () => deleteMemory(ctx), t("Memory deleted", "মেমরি মুছে ফেলা হয়েছে"))}>
          <Trash2 /> {t("Delete my memory", "আমার মেমরি মুছুন")}
        </Button>
      </div>
      {open ? (
        <div className="mt-4">
          {memory.isLoading ? <p className="text-muted-foreground">{t("Loading…", "লোড হচ্ছে…")}</p> : null}
          {memory.isError ? <p role="alert" className="text-coral-foreground">{t("Could not load the memory list.", "মেমরি তালিকা লোড করা যায়নি।")}</p> : null}
          {memory.data && memory.data.length === 0 ? <EmptyState>{t("Nothing is remembered about you.", "আপনার সম্পর্কে কিছুই মনে রাখা হয়নি।")}</EmptyState> : null}
          <ul className="space-y-2">
            {(memory.data ?? []).map((m) => (
              <li key={m.id} className="rounded-2xl border border-border bg-card p-3">
                <p>{m.content}</p>
                <p className="text-sm text-muted-foreground">
                  {m.kind === "preference" ? t("Preference", "পছন্দ") : t("Past record", "আগের রেকর্ড")} · {when(m.at_min, lang)}
                </p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="mt-4 grid gap-2 border-t border-border pt-4 sm:grid-cols-2">
        <Button variant="outline" onClick={() => void run("export", download, t("Your data was downloaded", "আপনার ডেটা ডাউনলোড হয়েছে"))}>
          <Download /> {t("Export my data", "আমার ডেটা ডাউনলোড করুন")}
        </Button>
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="outline">
              <Trash2 /> {t("Delete all my data", "আমার সব ডেটা মুছুন")}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("Delete everything in your demo copy?", "আপনার ডেমো কপির সব কিছু মুছবেন?")}</AlertDialogTitle>
              <AlertDialogDescription>{t("Your whole copy of the demo data is deleted from the database and you return to the home page.", "আপনার ডেমো ডেটার পুরো কপি ডেটাবেজ থেকে মুছে যাবে এবং আপনি হোম পেজে ফিরে যাবেন।")}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("Keep it", "রেখে দিন")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() =>
                  void deleteMyData().then(
                    () => navigate({ to: "/" }),
                    () => undefined,
                  )
                }
              >
                {t("Delete", "মুছুন")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </Panel>
  );
}
