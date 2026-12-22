import { describe, expect, it } from "vitest";

import { estimateFor, sessionStats, type QueueEntryLite, type SessionLite } from "@/lib/queue";
import { followupPriority, kbSearch } from "@/lib/rules";
import { findEmergency, looksLikeSymptom } from "@/lib/safety";

const settings = { report_visit_min: 3, warn_slack_min: 20, travel_min: 10 };

function evening(): { entries: QueueEntryLite[]; session: SessionLite } {
  const entries: QueueEntryLite[] = [];
  for (let serial = 1; serial <= 20; serial++) {
    const done = serial <= 10;
    entries.push({
      id: `q${serial}`,
      session_id: "s1",
      serial,
      lane: "regular",
      status: done ? "done" : serial === 11 ? "serving" : "waiting",
      called_at_min: done ? -70 + (serial - 1) * 7 : serial === 11 ? 0 : null,
      done_at_min: done ? -70 + serial * 7 : null,
    });
  }
  return { entries, session: { id: "s1", day_offset: 0, starts_min: -90, ends_min: 165, resume_at_min: null, report_priority: false } };
}

describe("Queue Agent estimate", () => {
  it("uses the average visit length and the patients ahead", () => {
    const { entries, session } = evening();
    const stats = sessionStats(entries, session, 0, settings);
    expect(stats.avgVisit).toBe(7);
    const mine = estimateFor(stats, "q15", 0, 10);
    // Serial 11 is inside for 7 more minutes, then 12, 13 and 14 take 7 minutes each.
    expect(mine?.ahead).toBe(3);
    expect(mine?.mid).toBe(28);
    expect(mine?.leaveAt).toBe((mine?.low ?? 0) - 15);
  });

  it("moves every estimate later by the doctor's delay", () => {
    const { entries, session } = evening();
    const before = estimateFor(sessionStats(entries, session, 0, settings), "q15", 0, 10);
    const after = estimateFor(sessionStats(entries, { ...session, resume_at_min: 15 }, 0, settings), "q15", 0, 10);
    expect((after?.mid ?? 0) - (before?.mid ?? 0)).toBe(15);
  });

  it("moves the patient earlier when someone ahead is a no-show", () => {
    const { entries, session } = evening();
    const before = estimateFor(sessionStats(entries, session, 0, settings), "q15", 0, 10);
    const changed = entries.map((e) => (e.id === "q12" ? { ...e, status: "no_show" } : e));
    const after = estimateFor(sessionStats(changed, session, 0, settings), "q15", 0, 10);
    expect(after?.ahead).toBe(2);
    expect(after?.mid ?? 0).toBeLessThan(before?.mid ?? 0);
  });

  it("warns when the report lane would finish too close to the doctor leaving", () => {
    const { entries, session } = evening();
    const report: QueueEntryLite = { id: "r1", session_id: "s1", serial: 1, lane: "report", status: "waiting", called_at_min: null, done_at_min: null };
    expect(sessionStats([...entries, report], session, 0, settings).reportWarning).toBe(false);
    expect(sessionStats([...entries, report], { ...session, ends_min: 80 }, 0, settings).reportWarning).toBe(true);
    expect(sessionStats([...entries, report], { ...session, ends_min: 80, report_priority: true }, 0, settings).reportWarning).toBe(false);
  });
});

describe("Emergency check", () => {
  it("catches emergency signs in English, Bangla and Banglish", () => {
    expect(findEmergency("I have severe chest pain since morning")).not.toBeNull();
    expect(findEmergency("আমার বাবার শ্বাসকষ্ট হচ্ছে")).not.toBeNull();
    expect(findEmergency("amar buke betha, shash nite parchi na")).not.toBeNull();
    expect(findEmergency("heavy bleeding after a fall")).not.toBeNull();
    expect(findEmergency("she fainted in the kitchen")).not.toBeNull();
  });

  it("lets ordinary complaints through", () => {
    expect(findEmergency("3 din dhore jor ar kashi")).toBeNull();
    expect(findEmergency("knee pain when climbing stairs")).toBeNull();
  });
});

describe("Follow-up order", () => {
  it('puts "worse" answers above every other answer', () => {
    const base = { status: "answered", new_problem: "", taking_medicine: true, doctor_reply: null };
    const worse = followupPriority({ ...base, feeling: "worse" });
    const same = followupPriority({ ...base, feeling: "same" });
    const better = followupPriority({ ...base, feeling: "better" });
    expect(worse).toBeLessThan(same);
    expect(same).toBeLessThan(better);
  });
});

describe("Knowledge base search", () => {
  const docs = [
    { id: "k1", title: "Fees and payment", title_bn: "ফি ও পেমেন্ট", body: "The fee is paid at the chamber.", tags: "fee taka koto ফি টাকা কত" },
    { id: "k2", title: "Report fast lane", title_bn: "রিপোর্ট ফাস্ট লেন", body: "Join the report lane.", tags: "report dekhabo রিপোর্ট দেখাবো" },
  ];

  it("finds the right document for Bangla and Banglish questions", () => {
    expect(kbSearch("ডাক্তারের ফি কত টাকা?", docs)[0]?.doc.id).toBe("k1");
    expect(kbSearch("report dekhabo kivabe", docs)[0]?.doc.id).toBe("k2");
  });

  it("returns nothing when no document matches", () => {
    expect(kbSearch("football match score", docs)).toHaveLength(0);
  });

  it("recognises a symptom description", () => {
    expect(looksLikeSymptom("amar 3 din dhore jor ")).toBe(true);
    expect(looksLikeSymptom("doctor er fee koto taka")).toBe(false);
  });
});
