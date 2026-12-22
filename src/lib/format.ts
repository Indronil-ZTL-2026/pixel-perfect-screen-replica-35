export type Lang = "en" | "bn";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

export function bnDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function num(value: string | number, lang: Lang): string {
  return lang === "bn" ? bnDigits(value) : String(value);
}

/** Minutes on the demo clock: 0 is 8:00 PM on the demo evening. */
export function clock(min: number, lang: Lang = "en"): string {
  const total = (((20 * 60 + Math.round(min)) % 1440) + 1440) % 1440;
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const mm = String(m).padStart(2, "0");
  if (lang === "bn") {
    const part = h24 < 4 ? "রাত" : h24 < 12 ? "সকাল" : h24 < 16 ? "দুপুর" : h24 < 18 ? "বিকাল" : h24 < 20 ? "সন্ধ্যা" : "রাত";
    return `${part} ${bnDigits(`${h12}:${mm}`)}`;
  }
  return `${h12}:${mm} ${h24 < 12 ? "AM" : "PM"}`;
}

/** A time with its day, for logs and past records. */
export function when(min: number, lang: Lang = "en"): string {
  const day = Math.floor((20 * 60 + Math.round(min)) / 1440);
  const time = clock(min, lang);
  if (day === 0) return lang === "bn" ? `আজ ${time}` : `Today ${time}`;
  if (day === 1) return lang === "bn" ? `আগামীকাল ${time}` : `Tomorrow ${time}`;
  if (day === -1) return lang === "bn" ? `গতকাল ${time}` : `Yesterday ${time}`;
  if (day < 0) return lang === "bn" ? `${bnDigits(-day)} দিন আগে` : `${-day} days ago`;
  return lang === "bn" ? `${bnDigits(day)} দিন পরে ${time}` : `In ${day} days, ${time}`;
}

export function range(low: number, high: number, lang: Lang = "en"): string {
  return lang === "bn" ? `${clock(low, lang)} – ${bnDigits(clock(high, "en").replace(/ (AM|PM)/, ""))}` : `${clock(low).replace(/ (AM|PM)/, "")} – ${clock(high)}`;
}

export function taka(amount: number, lang: Lang = "en"): string {
  return `৳${num(amount.toLocaleString("en-IN"), lang)}`;
}

export function newId(prefix: string): string {
  return `${prefix}x${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36).padStart(2, "0")}`;
}

export function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}
