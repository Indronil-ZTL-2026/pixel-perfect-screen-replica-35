/** Built-in rules used when the live AI service is slow, switched off or unavailable. Results are labelled "Demo logic". */

export type AiSource = "ai" | "demo_logic";

export type Suggestion = {
  text: string;
  reason: string;
  confidence: number;
  source: AiSource;
};

const WORDS: [RegExp, string][] = [
  [/jor|jhor|jwor|জ্বর|fever/i, "fever"],
  [/kashi|কাশি|cough/i, "cough"],
  [/matha.?b[ey]tha|মাথা ?ব্যথা|headache/i, "headache"],
  [/matha ghor|মাথা ঘোর|dizz/i, "dizziness"],
  [/pet|পেট|stomach|gastric|গ্যাস্ট্রিক/i, "stomach trouble"],
  [/bomi|বমি|vomit/i, "vomiting"],
  [/komor|কোমর|back pain/i, "back pain"],
  [/hatu|হাঁটু|knee/i, "knee pain"],
  [/chulkani|চুলকানি|rash|itch/i, "itching or rash"],
  [/durbol|দুর্বল|weak/i, "weakness"],
  [/gola|গলা|throat/i, "sore throat"],
  [/urine|proshrab|প্রস্রাব/i, "urine trouble"],
  [/pressure|প্রেসার/i, "blood pressure"],
  [/sugar|diabet|ডায়াবেটিস/i, "diabetes"],
  [/ghum|ঘুম|sleep/i, "sleep trouble"],
];

function shorten(text: string, max: number): string {
  const clean = text.trim().replace(/\s+/g, " ");
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

export function ruleIntake(text: string): Suggestion {
  const found = WORDS.filter(([re]) => re.test(text)).map(([, label]) => label);
  const duration = /(\d+|[০-৯]+)\s*(din|দিন|day|days|week|weeks|shoptaho|সপ্তাহ|mash|মাস|month|months)/i.exec(text);
  const head = found.length > 0 ? `Mentions ${found.join(", ")}` : "Complaint in the patient's own words";
  const dur = duration ? ` for ${duration[0]}` : "";
  return {
    text: `${head}${dur}. Patient wrote: "${shorten(text, 140)}"`,
    reason: "Built-in rules picked out the symptom words and kept the patient's own text.",
    confidence: found.length > 0 ? 0.6 : 0.4,
    source: "demo_logic",
  };
}

export type FollowupAnswers = { feeling: "better" | "same" | "worse"; newProblem: string; taking: boolean };

export function ruleFollowup(a: FollowupAnswers): Suggestion {
  const feel = a.feeling === "worse" ? "Feels worse after 7 days." : a.feeling === "same" ? "No change after 7 days." : "Feels better after 7 days.";
  const problem = a.newProblem.trim() ? ` New: "${shorten(a.newProblem, 120)}".` : " No new problem.";
  const med = a.taking ? " Taking the medicine." : " Not taking the medicine.";
  return { text: `${feel}${problem}${med}`, reason: followupReason(a), confidence: 0.7, source: "demo_logic" };
}

export function followupReason(a: FollowupAnswers): string {
  if (a.feeling === "worse") return 'Answer is "worse", so it is placed first.';
  if (!a.taking) return "The medicine is not being taken, so it is placed near the top.";
  if (a.newProblem.trim()) return "A new problem was written, so it is placed above routine answers.";
  return `Answer is "${a.feeling}" with no new problem.`;
}

/** Lower number is shown first on the doctor's list. */
export function followupPriority(f: { status: string; feeling: string | null; new_problem: string | null; taking_medicine: boolean | null; doctor_reply: string | null }): number {
  if (f.status === "due") return 9;
  const replied = f.doctor_reply ? 4 : 0;
  if (f.feeling === "worse") return 0 + replied;
  if (f.taking_medicine === false) return 1 + replied;
  if ((f.new_problem ?? "").trim()) return 2 + replied;
  if (f.feeling === "same") return 3 + replied;
  return 4 + replied;
}

export type KbDoc = { id: string; title: string; title_bn: string; body: string; tags: string };

function tokens(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}৳]+/u)
    .filter((w) => w.length >= 3 || /[\u0980-\u09FF]{2,}/.test(w) || w === "৳");
}

const STOP = new Set(["the", "and", "for", "how", "what", "can", "does", "are", "you", "with", "this", "that", "ami", "amar", "ki", "kore", "hobe", "আমি", "আমার", "কি", "কী", "হবে", "করে", "করব", "chai", "চাই", "korbo", "from", "have", "when"]);

export function kbSearch<T extends KbDoc>(question: string, docs: T[]): { doc: T; score: number }[] {
  const words = [...new Set(tokens(question))].filter((w) => !STOP.has(w));
  const scored = docs.map((doc) => {
    const tags = ` ${doc.tags.toLowerCase()} `;
    const title = `${doc.title} ${doc.title_bn}`.toLowerCase();
    const body = doc.body.toLowerCase();
    let score = 0;
    for (const w of words) {
      if (tags.includes(w)) score += 3;
      if (title.includes(w)) score += 2;
      if (body.includes(w)) score += 1;
    }
    return { doc, score };
  });
  return scored.filter((s) => s.score >= 2).sort((a, b) => b.score - a.score);
}

export function ruleKbAnswer(doc: KbDoc): Suggestion {
  const sentences = doc.body.split(/(?<=[.!?])\s+/).slice(0, 3).join(" ");
  return {
    text: sentences,
    reason: `Built-in search matched the document "${doc.title}".`,
    confidence: 0.6,
    source: "demo_logic",
  };
}
