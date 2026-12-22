import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export type Core = {
  uid: string;
  state: Tables<"demo_state">;
  chambers: Tables<"chambers">[];
  doctors: Tables<"doctors">[];
  users: Tables<"app_users">[];
  patients: Tables<"patients">[];
  sessions: Tables<"chamber_sessions">[];
  queue: Tables<"queue_entries">[];
  waitlist: Tables<"waitlist_entries">[];
  followups: Tables<"followups">[];
  agents: Tables<"ai_agents">[];
  automations: Tables<"automations">[];
};

let ready: Promise<string> | null = null;

/** Opens a private demo copy for this visitor: no email, no password. */
export function ensureDemo(): Promise<string> {
  if (!ready) {
    ready = (async () => {
      const current = await supabase.auth.getSession();
      let uid = current.data.session?.user.id;
      if (!uid) {
        const created = await supabase.auth.signInAnonymously();
        if (created.error || !created.data.user) throw new Error(created.error?.message ?? "Could not open the demo");
        uid = created.data.user.id;
      }
      const seeded = await supabase.rpc("ensure_demo");
      if (seeded.error) throw new Error(seeded.error.message);
      return uid;
    })().catch((error: unknown) => {
      ready = null;
      throw error;
    });
  }
  return ready;
}

export function forgetDemoSession(): void {
  ready = null;
}

function rows<T>(result: { data: T[] | null; error: { message: string } | null }): T[] {
  if (result.error) throw new Error(result.error.message);
  return result.data ?? [];
}

export async function loadCore(): Promise<Core> {
  const uid = await ensureDemo();
  let stateRes = await supabase.from("demo_state").select("*").maybeSingle();
  if (stateRes.error) throw new Error(stateRes.error.message);
  if (!stateRes.data) {
    const seeded = await supabase.rpc("ensure_demo");
    if (seeded.error) throw new Error(seeded.error.message);
    stateRes = await supabase.from("demo_state").select("*").maybeSingle();
  }
  if (!stateRes.data) throw new Error("The demo data could not be prepared");
  const [chambers, doctors, users, patients, sessions, queue, waitlist, followups, agents, automations] = await Promise.all([
    supabase.from("chambers").select("*").order("id"),
    supabase.from("doctors").select("*").order("id"),
    supabase.from("app_users").select("*").order("id"),
    supabase.from("patients").select("*").order("id").limit(1000),
    supabase.from("chamber_sessions").select("*").order("id"),
    supabase.from("queue_entries").select("*").order("serial").limit(1000),
    supabase.from("waitlist_entries").select("*").order("created_min").order("id"),
    supabase.from("followups").select("*").order("id"),
    supabase.from("ai_agents").select("*").order("sort"),
    supabase.from("automations").select("*").order("sort"),
  ]);
  return {
    uid,
    state: stateRes.data,
    chambers: rows(chambers),
    doctors: rows(doctors),
    users: rows(users),
    patients: rows(patients),
    sessions: rows(sessions),
    queue: rows(queue),
    waitlist: rows(waitlist),
    followups: rows(followups),
    agents: rows(agents),
    automations: rows(automations),
  };
}

export const CORE_KEY = ["core"] as const;

export function useCore() {
  return useQuery({ queryKey: CORE_KEY, queryFn: loadCore, refetchInterval: 4000, staleTime: 1000, retry: 1 });
}

/** The demo clock stops at 11:20 PM so an old tab never shows a time after the chamber has closed. */
export const CLOCK_CAP_MIN = 200;

export function nowMinFrom(startedAt: string): number {
  const elapsed = Math.floor((Date.now() - new Date(startedAt).getTime()) / 60000);
  return Math.min(CLOCK_CAP_MIN, Math.max(0, elapsed));
}

export function useNowMin(startedAt: string | undefined): number {
  const [now, setNow] = useState(0);
  useEffect(() => {
    if (!startedAt) return;
    const tick = () => setNow(nowMinFrom(startedAt));
    tick();
    const timer = window.setInterval(tick, 5000);
    return () => window.clearInterval(timer);
  }, [startedAt]);
  return now;
}

const CHANNEL = "niramoy-demo";

/** Tells the visitor's other open tabs that the demo data changed. */
export function announceChange(): void {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("changed");
  channel.close();
}

export function useDemoSync(): void {
  const client = useQueryClient();
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => {
      void client.invalidateQueries();
    };
    return () => channel.close();
  }, [client]);
}

export function patientOf(core: Core, id: string): Tables<"patients"> | undefined {
  return core.patients.find((p) => p.id === id);
}

export function doctorOf(core: Core, id: string): Tables<"doctors"> | undefined {
  return core.doctors.find((d) => d.id === id);
}

export function settingsOf(core: Core) {
  return {
    report_visit_min: core.state.report_visit_min,
    warn_slack_min: core.state.warn_slack_min,
    travel_min: core.state.travel_min,
  };
}

export const LIVE_SESSION_ID = "s1";
