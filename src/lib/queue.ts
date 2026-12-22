/** Queue Agent arithmetic. Pure functions so the patient, assistant and doctor screens always agree. */

export type QueueEntryLite = {
  id: string;
  session_id: string;
  serial: number;
  lane: string;
  status: string;
  called_at_min: number | null;
  done_at_min: number | null;
};

export type SessionLite = {
  id: string;
  day_offset: number;
  starts_min: number;
  ends_min: number;
  resume_at_min: number | null;
  report_priority: boolean;
};

export type QueueSettings = { report_visit_min: number; warn_slack_min: number; travel_min: number };

export const DEFAULT_VISIT_MIN = 7;
export const LEAVE_MARGIN_MIN = 5;

export type SessionStats = {
  avgVisit: number;
  finishedVisits: number;
  noShows: number;
  noShowRate: number;
  serving: QueueEntryLite | null;
  lateMin: number;
  waitingRegular: QueueEntryLite[];
  waitingReport: QueueEntryLite[];
  startAt: Map<string, number>;
  ahead: Map<string, number>;
  finishAll: number;
  reportDoneAt: number | null;
  reportWarning: boolean;
  slackMin: number | null;
};

const bySerial = (a: QueueEntryLite, b: QueueEntryLite) => a.serial - b.serial;

export function sessionStats(all: QueueEntryLite[], session: SessionLite, now: number, settings: QueueSettings): SessionStats {
  const entries = all.filter((e) => e.session_id === session.id);
  const regular = entries.filter((e) => e.lane === "regular");
  const durations = regular
    .filter((e) => e.status === "done" && e.called_at_min != null && e.done_at_min != null)
    .map((e) => (e.done_at_min ?? 0) - (e.called_at_min ?? 0))
    .filter((d) => d > 0);
  const mean = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : DEFAULT_VISIT_MIN;
  const avgVisit = Math.min(20, Math.max(3, mean));
  const noShows = regular.filter((e) => e.status === "no_show").length;
  const seen = durations.length + noShows;
  const noShowRate = seen >= 5 ? Math.min(0.3, noShows / seen) : 0;

  const future = session.day_offset > 0;
  const serving = future ? null : (entries.find((e) => e.status === "serving") ?? null);
  const delayed = !future && session.resume_at_min != null && session.resume_at_min > now;
  const lateMin = delayed ? (session.resume_at_min ?? now) - now : 0;
  let cursor = future ? session.starts_min : delayed ? (session.resume_at_min ?? now) : now;
  if (serving) {
    const length = serving.lane === "report" ? settings.report_visit_min : avgVisit;
    const used = delayed ? 0 : now - (serving.called_at_min ?? now);
    cursor += Math.max(1, length - used);
  }

  const waitingRegular = regular.filter((e) => e.status === "waiting").sort(bySerial);
  const waitingReport = entries.filter((e) => e.lane === "report" && e.status === "waiting").sort(bySerial);
  const order = session.report_priority ? [...waitingReport, ...waitingRegular] : [...waitingRegular, ...waitingReport];

  const startAt = new Map<string, number>();
  const ahead = new Map<string, number>();
  let reportDoneAt: number | null = null;
  order.forEach((e, index) => {
    startAt.set(e.id, cursor);
    ahead.set(e.id, index);
    if (e.lane === "report") {
      cursor += settings.report_visit_min;
      reportDoneAt = cursor;
    } else {
      cursor += avgVisit * (1 - noShowRate);
    }
  });

  const slackMin = reportDoneAt == null ? null : session.ends_min - reportDoneAt;
  const reportWarning = !future && waitingReport.length > 0 && !session.report_priority && slackMin != null && slackMin < settings.warn_slack_min;

  return {
    avgVisit,
    finishedVisits: durations.length,
    noShows,
    noShowRate,
    serving,
    lateMin,
    waitingRegular,
    waitingReport,
    startAt,
    ahead,
    finishAll: cursor,
    reportDoneAt,
    reportWarning,
    slackMin,
  };
}

export type Estimate = { mid: number; low: number; high: number; leaveAt: number; ahead: number };

export function estimateFor(stats: SessionStats, entryId: string, now: number, travelMin: number): Estimate | null {
  const mid = stats.startAt.get(entryId);
  if (mid == null) return null;
  const spread = Math.max(4, Math.round((mid - now) * 0.15));
  const low = Math.max(now, Math.round(mid - spread));
  const high = Math.round(mid + spread);
  return { mid: Math.round(mid), low, high, leaveAt: low - travelMin - LEAVE_MARGIN_MIN, ahead: stats.ahead.get(entryId) ?? 0 };
}

/** One sentence that names the numbers the estimate used. */
export function estimateReason(stats: SessionStats, ahead: number, lang: "en" | "bn"): string {
  const avg = Math.round(stats.avgVisit);
  const late = Math.round(stats.lateMin);
  const seen = stats.finishedVisits + stats.noShows;
  if (lang === "bn") {
    const parts = [`আজ একজন রোগী দেখতে গড়ে ${avg} মিনিট লাগছে`, `আপনার আগে ${ahead} জন আছেন`];
    if (late > 0) parts.push(`ডাক্তার ${late} মিনিট দেরিতে আছেন`);
    if (stats.noShows > 0) parts.push(`${seen} জনের মধ্যে ${stats.noShows} জন আসেননি`);
    return `${parts.join(", ")}।`.replace(/[0-9]/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)] ?? d);
  }
  const parts = [`a visit takes about ${avg} minutes tonight`, `${ahead} ${ahead === 1 ? "patient is" : "patients are"} before you`];
  if (late > 0) parts.push(`the doctor is ${late} minutes late`);
  if (stats.noShows > 0) parts.push(`${stats.noShows} of ${seen} patients did not come`);
  const text = parts.join(", ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}
