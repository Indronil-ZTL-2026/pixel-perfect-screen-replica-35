/** Emergency signs in English, Bangla and Banglish. Checked before any queue, AI or knowledge step. */
const EMERGENCY_TERMS: string[] = [
  "chest pain", "pain in my chest", "pain in chest", "heart attack", "can't breathe", "cant breathe", "cannot breathe",
  "trouble breathing", "difficulty breathing", "hard to breathe", "shortness of breath", "not breathing",
  "heavy bleeding", "bleeding a lot", "bleeding heavily", "won't stop bleeding", "fainted", "fainting", "passed out",
  "unconscious", "seizure", "convulsion", "stroke", "face drooping", "poison", "suicid",
  "বুকে ব্যথা", "বুকে তীব্র", "বুক ব্যথা", "বুকে চাপ", "শ্বাসকষ্ট", "শ্বাস কষ্ট", "শ্বাস নিতে পারছ", "শ্বাস নিতে কষ্ট", "শ্বাস নিতে খুব",
  "দম বন্ধ", "রক্তপাত", "অনেক রক্ত", "রক্ত বন্ধ হচ্ছে না", "অজ্ঞান", "জ্ঞান হারা", "বেহুঁশ", "খিঁচুনি", "বিষ খে", "স্ট্রোক",
  "buke betha", "buke batha", "buk betha", "buke bytha", "buke chap", "shash kosto", "shashkosto", "shas kosto", "shaskosto",
  "sas kosto", "nishash nite", "shash nite parchi na", "dom bondho", "onek rokto", "rokto porche", "rokto bondho hocche na",
  "ogyan", "oggan", "behush", "khichuni", "bish khe",
];

export const EMERGENCY_MESSAGE = "This may be an emergency. Go to the nearest hospital now or call 999.";
export const EMERGENCY_MESSAGE_BN = "এটি জরুরি অবস্থা হতে পারে। এখনই কাছের হাসপাতালে যান অথবা ৯৯৯ নম্বরে কল করুন।";

export function findEmergency(text: string): string | null {
  const lower = text.toLowerCase().replace(/\s+/g, " ");
  for (const term of EMERGENCY_TERMS) {
    if (lower.includes(term)) return term;
  }
  return null;
}

const SYMPTOM_TERMS: string[] = [
  "pain", "fever", "cough", "vomit", "dizzy", "dizziness", "rash", "itch", "weak", "headache", "diarrhea", "diarrhoea", "swelling", "burning", "sore throat", "cold",
  "betha", "batha", "bytha", "jor ", "jhor", "jwor", "kashi", "bomi", "matha ghor", "chulkani", "durbol", "patla paykhana", "thanda", "gola betha", "jala",
  "ব্যথা", "জ্বর", "কাশি", "বমি", "মাথা ঘোর", "চুলকানি", "দুর্বল", "পাতলা পায়খানা", "ঠান্ডা", "জ্বালা", "ফুলে",
];

const TOPIC_TERMS: string[] = [
  "serial", "fee", "taka", "report", "waitlist", "follow", "chamber", "kokhon", "kothay", "cancel", "privacy", "payment", "bring", "queue", "time", "open",
  "সিরিয়াল", "ফি", "টাকা", "রিপোর্ট", "ওয়েটলিস্ট", "ফলো", "চেম্বার", "কখন", "কোথায়", "বাতিল", "খোলা",
];

/** True when the text reads like a description of a symptom rather than a question about the service. */
export function looksLikeSymptom(text: string): boolean {
  const lower = ` ${text.toLowerCase()} `;
  const symptom = SYMPTOM_TERMS.some((term) => lower.includes(term));
  if (!symptom) return false;
  return !TOPIC_TERMS.some((term) => lower.includes(term));
}
