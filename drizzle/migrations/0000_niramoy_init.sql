
CREATE TABLE public.demo_state (
  demo_id uuid PRIMARY KEY,
  clock_started_at timestamptz NOT NULL DEFAULT now(),
  me_patient_id text NOT NULL DEFAULT 'p15',
  memory_consent boolean NOT NULL DEFAULT true,
  country text NOT NULL DEFAULT 'Bangladesh',
  default_language text NOT NULL DEFAULT 'bn',
  currency text NOT NULL DEFAULT 'BDT',
  timezone text NOT NULL DEFAULT 'Asia/Dhaka',
  followup_days integer NOT NULL DEFAULT 7,
  report_visit_min integer NOT NULL DEFAULT 3,
  warn_slack_min integer NOT NULL DEFAULT 20,
  travel_min integer NOT NULL DEFAULT 10,
  sms_sandbox boolean NOT NULL DEFAULT true
);
CREATE TABLE public.chambers (
  demo_id uuid NOT NULL, id text NOT NULL,
  name text NOT NULL, name_bn text NOT NULL, address text NOT NULL, address_bn text NOT NULL,
  phone_masked text NOT NULL, status text NOT NULL DEFAULT 'pending', applied_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id)
);
CREATE TABLE public.doctors (
  demo_id uuid NOT NULL, id text NOT NULL,
  name text NOT NULL, name_bn text NOT NULL, specialty text NOT NULL, specialty_bn text NOT NULL,
  degree text NOT NULL, chamber_id text NOT NULL, fee_bdt integer NOT NULL, next_free_in_days integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, chamber_id) REFERENCES public.chambers (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX doctors_chamber_idx ON public.doctors (demo_id, chamber_id);
CREATE TABLE public.app_users (
  demo_id uuid NOT NULL, id text NOT NULL,
  name text NOT NULL, role text NOT NULL, phone_masked text NOT NULL, works_at text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active', last_active_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id)
);
CREATE TABLE public.patients (
  demo_id uuid NOT NULL, id text NOT NULL,
  name text NOT NULL, name_bn text NOT NULL, phone_masked text NOT NULL, age integer NOT NULL,
  sex text NOT NULL, village text NOT NULL, village_bn text NOT NULL, guardian_id text,
  PRIMARY KEY (demo_id, id)
);
CREATE INDEX patients_guardian_idx ON public.patients (demo_id, guardian_id);
CREATE TABLE public.chamber_sessions (
  demo_id uuid NOT NULL, id text NOT NULL,
  doctor_id text NOT NULL, chamber_id text NOT NULL, day_offset integer NOT NULL DEFAULT 0,
  starts_min integer NOT NULL, ends_min integer NOT NULL, resume_at_min integer,
  doctor_status text NOT NULL DEFAULT 'in_chamber', late_total_min integer NOT NULL DEFAULT 0,
  capacity integer NOT NULL DEFAULT 33, booked_base integer NOT NULL DEFAULT 0,
  report_priority boolean NOT NULL DEFAULT false, report_warning_closed boolean NOT NULL DEFAULT false,
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, doctor_id) REFERENCES public.doctors (demo_id, id) ON DELETE CASCADE,
  FOREIGN KEY (demo_id, chamber_id) REFERENCES public.chambers (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX chamber_sessions_doctor_idx ON public.chamber_sessions (demo_id, doctor_id);
CREATE INDEX chamber_sessions_chamber_idx ON public.chamber_sessions (demo_id, chamber_id);
CREATE TABLE public.queue_entries (
  demo_id uuid NOT NULL, id text NOT NULL,
  session_id text NOT NULL, patient_id text NOT NULL, booked_by text,
  serial integer NOT NULL, lane text NOT NULL DEFAULT 'regular', status text NOT NULL DEFAULT 'waiting',
  source text NOT NULL DEFAULT 'booked', complaint text NOT NULL DEFAULT '',
  ai_summary text, ai_reason text, ai_source text, summary_status text NOT NULL DEFAULT 'none',
  report_note text, called_at_min integer, done_at_min integer, created_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, session_id) REFERENCES public.chamber_sessions (demo_id, id) ON DELETE CASCADE,
  FOREIGN KEY (demo_id, patient_id) REFERENCES public.patients (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX queue_entries_session_idx ON public.queue_entries (demo_id, session_id, lane, serial);
CREATE INDEX queue_entries_patient_idx ON public.queue_entries (demo_id, patient_id);
CREATE TABLE public.waitlist_entries (
  demo_id uuid NOT NULL, id text NOT NULL,
  doctor_id text NOT NULL, patient_id text NOT NULL, booked_by text, complaint text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'waiting', offered_serial integer, offered_min integer, created_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, doctor_id) REFERENCES public.doctors (demo_id, id) ON DELETE CASCADE,
  FOREIGN KEY (demo_id, patient_id) REFERENCES public.patients (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX waitlist_doctor_idx ON public.waitlist_entries (demo_id, doctor_id, created_min);
CREATE INDEX waitlist_patient_idx ON public.waitlist_entries (demo_id, patient_id);
CREATE TABLE public.followups (
  demo_id uuid NOT NULL, id text NOT NULL,
  patient_id text NOT NULL, doctor_id text NOT NULL, visit_reason text NOT NULL, visit_min integer NOT NULL,
  status text NOT NULL DEFAULT 'due', feeling text, new_problem text, taking_medicine boolean,
  ai_summary text, ai_reason text, ai_source text, summary_status text NOT NULL DEFAULT 'none',
  doctor_reply text, answered_min integer, replied_min integer,
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, patient_id) REFERENCES public.patients (demo_id, id) ON DELETE CASCADE,
  FOREIGN KEY (demo_id, doctor_id) REFERENCES public.doctors (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX followups_patient_idx ON public.followups (demo_id, patient_id);
CREATE INDEX followups_doctor_idx ON public.followups (demo_id, doctor_id, status);
CREATE TABLE public.ai_agents (
  demo_id uuid NOT NULL, id text NOT NULL,
  name text NOT NULL, kind text NOT NULL, purpose text NOT NULL, role_text text NOT NULL,
  inputs text NOT NULL, outputs text NOT NULL, limits text NOT NULL, human_point text NOT NULL,
  uses_live_ai boolean NOT NULL DEFAULT false, enabled boolean NOT NULL DEFAULT true,
  prompt text NOT NULL, last_activity_min integer NOT NULL DEFAULT 0, sort integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id)
);
CREATE TABLE public.ai_decisions (
  demo_id uuid NOT NULL, id text NOT NULL,
  agent_id text NOT NULL, subject text NOT NULL, input text NOT NULL, output text NOT NULL, reason text NOT NULL,
  confidence numeric NOT NULL DEFAULT 0.7, source text NOT NULL DEFAULT 'ai', status text NOT NULL DEFAULT 'pending',
  decided_by text, ref_type text, ref_id text, at_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, agent_id) REFERENCES public.ai_agents (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX ai_decisions_time_idx ON public.ai_decisions (demo_id, at_min DESC, id DESC);
CREATE INDEX ai_decisions_agent_idx ON public.ai_decisions (demo_id, agent_id);
CREATE INDEX ai_decisions_ref_idx ON public.ai_decisions (demo_id, ref_type, ref_id);
CREATE TABLE public.kb_docs (
  demo_id uuid NOT NULL, id text NOT NULL,
  title text NOT NULL, title_bn text NOT NULL, body text NOT NULL, tags text NOT NULL DEFAULT '',
  enabled boolean NOT NULL DEFAULT true, updated_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id)
);
CREATE TABLE public.automations (
  demo_id uuid NOT NULL, id text NOT NULL,
  name text NOT NULL, trigger_text text NOT NULL, action_text text NOT NULL, sample_message text NOT NULL,
  enabled boolean NOT NULL DEFAULT true, sort integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id)
);
CREATE TABLE public.automation_runs (
  demo_id uuid NOT NULL, id text NOT NULL,
  automation_id text NOT NULL, at_min integer NOT NULL DEFAULT 0, mode text NOT NULL DEFAULT 'live',
  result text NOT NULL DEFAULT 'ok', detail text NOT NULL DEFAULT '',
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, automation_id) REFERENCES public.automations (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX automation_runs_idx ON public.automation_runs (demo_id, automation_id, at_min DESC);
CREATE TABLE public.audit_log (
  demo_id uuid NOT NULL, id text NOT NULL,
  at_min integer NOT NULL DEFAULT 0, actor text NOT NULL, role text NOT NULL, area text NOT NULL DEFAULT 'queue',
  action text NOT NULL, detail text NOT NULL DEFAULT '',
  PRIMARY KEY (demo_id, id)
);
CREATE INDEX audit_log_time_idx ON public.audit_log (demo_id, at_min DESC, id DESC);
CREATE TABLE public.memory_items (
  demo_id uuid NOT NULL, id text NOT NULL,
  patient_id text NOT NULL, kind text NOT NULL, content text NOT NULL, at_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id),
  FOREIGN KEY (demo_id, patient_id) REFERENCES public.patients (demo_id, id) ON DELETE CASCADE
);
CREATE INDEX memory_items_patient_idx ON public.memory_items (demo_id, patient_id);
CREATE TABLE public.sms_outbox (
  demo_id uuid NOT NULL, id text NOT NULL,
  to_name text NOT NULL, to_masked text NOT NULL, body text NOT NULL, reason text NOT NULL DEFAULT '', at_min integer NOT NULL DEFAULT 0,
  PRIMARY KEY (demo_id, id)
);
CREATE INDEX sms_outbox_time_idx ON public.sms_outbox (demo_id, at_min DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.demo_state TO authenticated;
GRANT ALL ON public.demo_state TO service_role;
ALTER TABLE public.demo_state ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.demo_state FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chambers TO authenticated;
GRANT ALL ON public.chambers TO service_role;
ALTER TABLE public.chambers ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.chambers FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.doctors TO authenticated;
GRANT ALL ON public.doctors TO service_role;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.doctors FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_users TO authenticated;
GRANT ALL ON public.app_users TO service_role;
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.app_users FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.patients TO authenticated;
GRANT ALL ON public.patients TO service_role;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.patients FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.chamber_sessions TO authenticated;
GRANT ALL ON public.chamber_sessions TO service_role;
ALTER TABLE public.chamber_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.chamber_sessions FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.queue_entries TO authenticated;
GRANT ALL ON public.queue_entries TO service_role;
ALTER TABLE public.queue_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.queue_entries FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.waitlist_entries TO authenticated;
GRANT ALL ON public.waitlist_entries TO service_role;
ALTER TABLE public.waitlist_entries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.waitlist_entries FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.followups TO authenticated;
GRANT ALL ON public.followups TO service_role;
ALTER TABLE public.followups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.followups FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_agents TO authenticated;
GRANT ALL ON public.ai_agents TO service_role;
ALTER TABLE public.ai_agents ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.ai_agents FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.ai_decisions TO authenticated;
GRANT ALL ON public.ai_decisions TO service_role;
ALTER TABLE public.ai_decisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.ai_decisions FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.kb_docs TO authenticated;
GRANT ALL ON public.kb_docs TO service_role;
ALTER TABLE public.kb_docs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.kb_docs FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.automations TO authenticated;
GRANT ALL ON public.automations TO service_role;
ALTER TABLE public.automations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.automations FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.automation_runs TO authenticated;
GRANT ALL ON public.automation_runs TO service_role;
ALTER TABLE public.automation_runs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.automation_runs FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.audit_log TO authenticated;
GRANT ALL ON public.audit_log TO service_role;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.audit_log FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.memory_items TO authenticated;
GRANT ALL ON public.memory_items TO service_role;
ALTER TABLE public.memory_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.memory_items FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));

GRANT SELECT, INSERT, UPDATE, DELETE ON public.sms_outbox TO authenticated;
GRANT ALL ON public.sms_outbox TO service_role;
ALTER TABLE public.sms_outbox ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors use only their own demo copy" ON public.sms_outbox FOR ALL TO authenticated USING (demo_id = (select auth.uid())) WITH CHECK (demo_id = (select auth.uid()));


CREATE OR REPLACE FUNCTION public.demo_tables() RETURNS text[] LANGUAGE sql IMMUTABLE SET search_path = public AS $$ SELECT ARRAY['demo_state','chambers','doctors','app_users','patients','chamber_sessions','queue_entries','waitlist_entries','followups','ai_agents','ai_decisions','kb_docs','automations','automation_runs','audit_log','memory_items','sms_outbox']::text[] $$;

CREATE OR REPLACE FUNCTION public.copy_demo_template(target uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY public.demo_tables() LOOP
    EXECUTE format(
      'INSERT INTO public.%1$I SELECT (jsonb_populate_record(NULL::public.%1$I, to_jsonb(x) || jsonb_build_object(''demo_id'', $1) || CASE WHEN %2$L = ''demo_state'' THEN jsonb_build_object(''clock_started_at'', now()) ELSE ''{}''::jsonb END)).* FROM public.%1$I x WHERE x.demo_id = %3$L',
      t, t, '00000000-0000-0000-0000-000000000000') USING target;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.wipe_demo(target uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t text; arr text[] := public.demo_tables();
BEGIN
  FOR i IN REVERSE array_length(arr, 1)..1 LOOP
    t := arr[i];
    EXECUTE format('DELETE FROM public.%I WHERE demo_id = $1', t) USING target;
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION public.ensure_demo() RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'A demo session is required'; END IF;
  IF EXISTS (SELECT 1 FROM public.demo_state WHERE demo_id = uid) THEN RETURN false; END IF;
  PERFORM public.copy_demo_template(uid);
  RETURN true;
END $$;

CREATE OR REPLACE FUNCTION public.reset_demo() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'A demo session is required'; END IF;
  PERFORM public.wipe_demo(uid);
  PERFORM public.copy_demo_template(uid);
END $$;

CREATE OR REPLACE FUNCTION public.delete_my_demo() RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'A demo session is required'; END IF;
  PERFORM public.wipe_demo(uid);
END $$;

REVOKE EXECUTE ON FUNCTION public.copy_demo_template(uuid), public.wipe_demo(uuid), public.ensure_demo(), public.reset_demo(), public.delete_my_demo(), public.demo_tables() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ensure_demo(), public.reset_demo(), public.delete_my_demo() TO authenticated;
GRANT EXECUTE ON FUNCTION public.copy_demo_template(uuid), public.wipe_demo(uuid), public.demo_tables() TO service_role;

INSERT INTO public.demo_state (demo_id) VALUES ('00000000-0000-0000-0000-000000000000');

INSERT INTO public.chambers (demo_id, id, name, name_bn, address, address_bn, phone_masked, status, applied_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'c1', 'Sadar Road Chamber', 'সদর রোড চেম্বার', 'Sadar Road, Barishal', 'সদর রোড, বরিশাল', '017*****410', 'approved', -43200),
  ('00000000-0000-0000-0000-000000000000', 'c2', 'Rupatali Health Point', 'রূপাতলী হেলথ পয়েন্ট', 'Rupatali Bus Stand Road, Barishal', 'রূপাতলী বাসস্ট্যান্ড রোড, বরিশাল', '018*****276', 'pending', -1440);

INSERT INTO public.doctors (demo_id, id, name, name_bn, specialty, specialty_bn, degree, chamber_id, fee_bdt, next_free_in_days) VALUES
  ('00000000-0000-0000-0000-000000000000', 'd1', 'Dr. Farhana Rahman', 'ডা. ফারহানা রহমান', 'Medicine', 'মেডিসিন', 'MBBS, FCPS (Medicine)', 'c1', 600, 4),
  ('00000000-0000-0000-0000-000000000000', 'd2', 'Dr. Kamrul Hasan', 'ডা. কামরুল হাসান', 'Child health', 'শিশু রোগ', 'MBBS, DCH', 'c1', 500, 1),
  ('00000000-0000-0000-0000-000000000000', 'd3', 'Dr. Nusrat Jahan', 'ডা. নুসরাত জাহান', 'Gynaecology', 'স্ত্রীরোগ', 'MBBS, DGO', 'c2', 700, 1);

INSERT INTO public.app_users (demo_id, id, name, role, phone_masked, works_at, status, last_active_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'u1', 'Shahin Alam', 'assistant', '017*****238', 'Sadar Road Chamber', 'active', -2),
  ('00000000-0000-0000-0000-000000000000', 'u2', 'Dr. Farhana Rahman', 'doctor', '017*****905', 'Sadar Road Chamber', 'active', -4),
  ('00000000-0000-0000-0000-000000000000', 'u3', 'Dr. Kamrul Hasan', 'doctor', '019*****644', 'Sadar Road Chamber', 'active', -1310),
  ('00000000-0000-0000-0000-000000000000', 'u4', 'Dr. Nusrat Jahan', 'doctor', '018*****351', 'Rupatali Health Point', 'pending', -1440),
  ('00000000-0000-0000-0000-000000000000', 'u5', 'Tanvir Ahmed', 'admin', '016*****772', 'Niramoy platform', 'active', -12),
  ('00000000-0000-0000-0000-000000000000', 'u6', 'Rahima Begum', 'patient', '017*****123', 'Charbaria village', 'active', -1);

INSERT INTO public.patients (demo_id, id, name, name_bn, phone_masked, age, sex, village, village_bn, guardian_id) VALUES
  ('00000000-0000-0000-0000-000000000000', 'p01', 'Abdul Malek', 'আব্দুল মালেক', '018*****348', 29, 'M', 'Chandramohan', 'চন্দ্রমোহন', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p02', 'Shirin Akter', 'শিরিন আক্তার', '019*****485', 36, 'F', 'Tungibaria', 'টুঙ্গিবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p03', 'Jahangir Hossain', 'জাহাঙ্গীর হোসেন', '016*****622', 43, 'M', 'Babuganj', 'বাবুগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p04', 'Momena Khatun', 'মোমেনা খাতুন', '015*****759', 50, 'F', 'Kashipur', 'কাশিপুর', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p05', 'Rafiqul Islam', 'রফিকুল ইসলাম', '013*****896', 57, 'M', 'Shayestabad', 'শায়েস্তাবাদ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p06', 'Salma Begum', 'সালমা বেগম', '017*****033', 64, 'F', 'Jagua', 'জাগুয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p07', 'Nurul Amin', 'নুরুল আমিন', '018*****170', 71, 'M', 'Bakerganj', 'বাকেরগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p08', 'Parvin Sultana', 'পারভীন সুলতানা', '019*****307', 27, 'F', 'Raipasha', 'রায়পাশা', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p09', 'Delwar Hossain', 'দেলোয়ার হোসেন', '016*****444', 34, 'M', 'Charkawa', 'চরকাউয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p10', 'Kohinoor Begum', 'কোহিনূর বেগম', '015*****581', 41, 'F', 'Rupatali', 'রূপাতলী', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p11', 'Mizanur Rahman', 'মিজানুর রহমান', '013*****718', 48, 'M', 'Charbaria', 'চরবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p12', 'Hasina Akter', 'হাসিনা আক্তার', '017*****855', 55, 'F', 'Chandramohan', 'চন্দ্রমোহন', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p13', 'Shahjahan Mia', 'শাহজাহান মিয়া', '018*****992', 62, 'M', 'Tungibaria', 'টুঙ্গিবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p14', 'Rokeya Khatun', 'রোকেয়া খাতুন', '019*****129', 69, 'F', 'Babuganj', 'বাবুগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p15', 'Rahima Begum', 'রহিমা বেগম', '017*****123', 46, 'F', 'Charbaria', 'চরবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p16', 'Abul Kalam', 'আবুল কালাম', '015*****403', 32, 'M', 'Shayestabad', 'শায়েস্তাবাদ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p17', 'Nasima Akter', 'নাসিমা আক্তার', '013*****540', 39, 'F', 'Jagua', 'জাগুয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p18', 'Sirajul Haque', 'সিরাজুল হক', '017*****677', 46, 'M', 'Bakerganj', 'বাকেরগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p19', 'Fatema Khatun', 'ফাতেমা খাতুন', '018*****814', 53, 'F', 'Raipasha', 'রায়পাশা', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p20', 'Habibur Rahman', 'হাবিবুর রহমান', '019*****951', 60, 'M', 'Charkawa', 'চরকাউয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p21', 'Jesmin Ara', 'জেসমিন আরা', '016*****088', 67, 'F', 'Rupatali', 'রূপাতলী', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p22', 'Mokbul Hossain', 'মকবুল হোসেন', '015*****225', 23, 'M', 'Charbaria', 'চরবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p23', 'Aleya Begum', 'আলেয়া বেগম', '013*****362', 30, 'F', 'Chandramohan', 'চন্দ্রমোহন', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p24', 'Tofazzal Hossain', 'তোফাজ্জল হোসেন', '017*****499', 37, 'M', 'Tungibaria', 'টুঙ্গিবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p25', 'Lutfun Nahar', 'লুৎফুন নাহার', '018*****636', 44, 'F', 'Babuganj', 'বাবুগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p26', 'Anwar Hossain', 'আনোয়ার হোসেন', '019*****773', 51, 'M', 'Kashipur', 'কাশিপুর', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p27', 'Rina Akter', 'রিনা আক্তার', '016*****910', 58, 'F', 'Shayestabad', 'শায়েস্তাবাদ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p28', 'Shamsul Alam', 'শামসুল আলম', '015*****047', 65, 'M', 'Jagua', 'জাগুয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p29', 'Monowara Begum', 'মনোয়ারা বেগম', '013*****184', 72, 'F', 'Bakerganj', 'বাকেরগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p30', 'Kabir Hossain', 'কবির হোসেন', '017*****321', 28, 'M', 'Raipasha', 'রায়পাশা', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p31', 'Sufia Khatun', 'সুফিয়া খাতুন', '018*****458', 35, 'F', 'Charkawa', 'চরকাউয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p32', 'Ruhul Amin', 'রুহুল আমিন', '019*****595', 42, 'M', 'Rupatali', 'রূপাতলী', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p33', 'Taslima Akter', 'তাসলিমা আক্তার', '016*****732', 49, 'F', 'Charbaria', 'চরবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p34', 'Yunus Ali', 'ইউনুস আলী', '015*****869', 56, 'M', 'Chandramohan', 'চন্দ্রমোহন', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p35', 'Bilkis Begum', 'বিলকিস বেগম', '013*****006', 63, 'F', 'Tungibaria', 'টুঙ্গিবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p36', 'Motaleb Sikder', 'মোতালেব সিকদার', '017*****143', 70, 'M', 'Babuganj', 'বাবুগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p37', 'Rashida Khatun', 'রাশিদা খাতুন', '018*****280', 26, 'F', 'Kashipur', 'কাশিপুর', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p38', 'Faruk Howlader', 'ফারুক হাওলাদার', '019*****417', 33, 'M', 'Shayestabad', 'শায়েস্তাবাদ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p39', 'Zohra Begum', 'জোহরা বেগম', '016*****554', 40, 'F', 'Jagua', 'জাগুয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p40', 'Abdul Karim', 'আব্দুল করিম', '015*****691', 52, 'M', 'Charbaria', 'চরবাড়িয়া', 'p15'),
  ('00000000-0000-0000-0000-000000000000', 'p41', 'Sabina Yasmin', 'সাবিনা ইয়াসমিন', '013*****828', 54, 'F', 'Raipasha', 'রায়পাশা', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p42', 'Golam Mostafa', 'গোলাম মোস্তফা', '017*****965', 61, 'M', 'Charkawa', 'চরকাউয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p43', 'Marium Begum', 'মরিয়ম বেগম', '018*****102', 68, 'F', 'Rupatali', 'রূপাতলী', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p44', 'Lokman Hakim', 'লোকমান হাকিম', '019*****239', 24, 'M', 'Charbaria', 'চরবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p45', 'Ayesha Siddika', 'আয়েশা সিদ্দিকা', '016*****376', 31, 'F', 'Chandramohan', 'চন্দ্রমোহন', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p46', 'Harun Talukder', 'হারুন তালুকদার', '015*****513', 38, 'M', 'Tungibaria', 'টুঙ্গিবাড়িয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p47', 'Nargis Akter', 'নার্গিস আক্তার', '013*****650', 45, 'F', 'Babuganj', 'বাবুগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p48', 'Babul Mridha', 'বাবুল মৃধা', '017*****787', 52, 'M', 'Kashipur', 'কাশিপুর', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p49', 'Shefali Rani Das', 'শেফালী রানী দাস', '018*****924', 59, 'F', 'Shayestabad', 'শায়েস্তাবাদ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p50', 'Ismail Gazi', 'ইসমাইল গাজী', '019*****061', 66, 'M', 'Jagua', 'জাগুয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p51', 'Khadiza Begum', 'খাদিজা বেগম', '016*****198', 22, 'F', 'Bakerganj', 'বাকেরগঞ্জ', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p52', 'Sukumar Biswas', 'সুকুমার বিশ্বাস', '015*****335', 29, 'M', 'Raipasha', 'রায়পাশা', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p53', 'Morsheda Khanam', 'মোর্শেদা খানম', '013*****472', 36, 'F', 'Charkawa', 'চরকাউয়া', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p54', 'Amzad Khan', 'আমজাদ খান', '017*****609', 43, 'M', 'Rupatali', 'রূপাতলী', NULL),
  ('00000000-0000-0000-0000-000000000000', 'p55', 'Halima Khatun', 'হালিমা খাতুন', '018*****746', 50, 'F', 'Charbaria', 'চরবাড়িয়া', NULL);

INSERT INTO public.chamber_sessions (demo_id, id, doctor_id, chamber_id, day_offset, starts_min, ends_min, resume_at_min, doctor_status, late_total_min, capacity, booked_base) VALUES
  ('00000000-0000-0000-0000-000000000000', 's1', 'd1', 'c1', 0, -90, 165, NULL, 'in_chamber', 20, 33, 0),
  ('00000000-0000-0000-0000-000000000000', 's2', 'd2', 'c1', 1, 1320, 1530, NULL, 'not_arrived', 0, 30, 11),
  ('00000000-0000-0000-0000-000000000000', 's3', 'd3', 'c2', 1, 1350, 1560, NULL, 'not_arrived', 0, 25, 6);

INSERT INTO public.queue_entries (demo_id, id, session_id, patient_id, booked_by, serial, lane, status, source, complaint, ai_summary, ai_reason, ai_source, summary_status, report_note, called_at_min, done_at_min, created_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'q01', 's1', 'p01', NULL, 1, 'regular', 'done', 'booked', 'কোমরে ব্যথা, বসে থাকলে বাড়ে', 'Lower back pain, worse on sitting. No leg numbness reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -70, -64, -591),
  ('00000000-0000-0000-0000-000000000000', 'q02', 's1', 'p02', NULL, 2, 'regular', 'done', 'booked', 'ঠান্ডা লেগেছে, গলা ব্যথা', 'Cold and sore throat for 2 days. Can swallow food and water.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -64, -56, -582),
  ('00000000-0000-0000-0000-000000000000', 'q03', 's1', 'p03', NULL, 3, 'regular', 'done', 'booked', 'মাথা ঘোরে আর দুর্বল লাগে', 'Dizziness and weakness for several days. Has not fainted.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -56, -49, -573),
  ('00000000-0000-0000-0000-000000000000', 'q04', 's1', 'p04', NULL, 4, 'regular', 'done', 'booked', 'Skin e chulkani, 10 din', 'Itchy skin rash for 10 days. No fever reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'approved', NULL, -49, -41, -564),
  ('00000000-0000-0000-0000-000000000000', 'q05', 's1', 'p05', NULL, 5, 'regular', 'done', 'booked', 'গ্যাস্ট্রিকের ব্যথা, খাওয়ার পর পেট জ্বলে', 'Upper stomach burning after meals for about a week. No vomiting or blood reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -41, -34, -555),
  ('00000000-0000-0000-0000-000000000000', 'q06', 's1', 'p06', NULL, 6, 'regular', 'no_show', 'booked', 'Pressure er oshudh shesh, abar dekhate chai', 'Blood pressure medicine finished; wants a review.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, -34, -546),
  ('00000000-0000-0000-0000-000000000000', 'q07', 's1', 'p07', NULL, 7, 'regular', 'done', 'booked', 'Hat pa jhim jhim kore', 'Tingling in hands and feet for a month. Known diabetic.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -34, -27, -537),
  ('00000000-0000-0000-0000-000000000000', 'q08', 's1', 'p08', NULL, 8, 'regular', 'done', 'booked', 'Diabetes er follow up, sugar ektu beshi', 'Diabetes follow-up. Says home sugar readings are a little high.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'approved', NULL, -27, -20, -528),
  ('00000000-0000-0000-0000-000000000000', 'q09', 's1', 'p09', NULL, 9, 'regular', 'done', 'booked', 'Urine e jala pora', 'Burning when passing urine for 4 days. No fever reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -20, -12, -519),
  ('00000000-0000-0000-0000-000000000000', 'q10', 's1', 'p10', NULL, 10, 'regular', 'done', 'booked', 'Knee pain when climbing stairs, for two months', 'Both-knee pain on stairs for 2 months. No injury or swelling reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -12, -4, -510),
  ('00000000-0000-0000-0000-000000000000', 'q11', 's1', 'p11', NULL, 11, 'regular', 'serving', 'booked', 'ঘুম হয় না, বুক ধড়ফড় করে', 'Poor sleep with palpitations for 2 weeks. No chest pain reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, -4, NULL, -501),
  ('00000000-0000-0000-0000-000000000000', 'q12', 's1', 'p12', NULL, 12, 'regular', 'waiting', 'booked', '3 din dhore jor ar kashi, rate jor bere jay', 'Fever and cough for 3 days, fever higher at night. No breathing trouble reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'approved', NULL, NULL, NULL, -492),
  ('00000000-0000-0000-0000-000000000000', 'q13', 's1', 'p13', NULL, 13, 'regular', 'waiting', 'booked', 'কোমরে ব্যথা, বসে থাকলে বাড়ে', 'Lower back pain, worse on sitting. No leg numbness reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -483),
  ('00000000-0000-0000-0000-000000000000', 'q14', 's1', 'p14', NULL, 14, 'regular', 'waiting', 'booked', 'ঠান্ডা লেগেছে, গলা ব্যথা', 'Cold and sore throat for 2 days. Can swallow food and water.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -474),
  ('00000000-0000-0000-0000-000000000000', 'q15', 's1', 'p15', NULL, 15, 'regular', 'waiting', 'booked', '3 din dhore jor ar kashi, rate jor bere jay', 'Fever and cough for 3 days, fever higher at night. No breathing trouble reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -465),
  ('00000000-0000-0000-0000-000000000000', 'q16', 's1', 'p16', NULL, 16, 'regular', 'waiting', 'booked', 'Skin e chulkani, 10 din', 'Itchy skin rash for 10 days. No fever reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'pending', NULL, NULL, NULL, -456),
  ('00000000-0000-0000-0000-000000000000', 'q17', 's1', 'p17', NULL, 17, 'regular', 'waiting', 'booked', 'গ্যাস্ট্রিকের ব্যথা, খাওয়ার পর পেট জ্বলে', 'Upper stomach burning after meals for about a week. No vomiting or blood reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -447),
  ('00000000-0000-0000-0000-000000000000', 'q18', 's1', 'p18', NULL, 18, 'regular', 'waiting', 'booked', 'Pressure er oshudh shesh, abar dekhate chai', 'Blood pressure medicine finished; wants a review.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -438),
  ('00000000-0000-0000-0000-000000000000', 'q19', 's1', 'p19', NULL, 19, 'regular', 'waiting', 'booked', 'Hat pa jhim jhim kore', 'Tingling in hands and feet for a month. Known diabetic.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -429),
  ('00000000-0000-0000-0000-000000000000', 'q20', 's1', 'p20', NULL, 20, 'regular', 'waiting', 'booked', 'Diabetes er follow up, sugar ektu beshi', 'Diabetes follow-up. Says home sugar readings are a little high.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'pending', NULL, NULL, NULL, -420),
  ('00000000-0000-0000-0000-000000000000', 'q21', 's1', 'p21', NULL, 21, 'regular', 'waiting', 'booked', 'Urine e jala pora', 'Burning when passing urine for 4 days. No fever reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -411),
  ('00000000-0000-0000-0000-000000000000', 'q22', 's1', 'p22', NULL, 22, 'regular', 'waiting', 'booked', 'Knee pain when climbing stairs, for two months', 'Both-knee pain on stairs for 2 months. No injury or swelling reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -402),
  ('00000000-0000-0000-0000-000000000000', 'q23', 's1', 'p23', NULL, 23, 'regular', 'waiting', 'booked', 'ঘুম হয় না, বুক ধড়ফড় করে', 'Poor sleep with palpitations for 2 weeks. No chest pain reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -393),
  ('00000000-0000-0000-0000-000000000000', 'q24', 's1', 'p24', NULL, 24, 'regular', 'waiting', 'booked', '3 din dhore jor ar kashi, rate jor bere jay', 'Fever and cough for 3 days, fever higher at night. No breathing trouble reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'pending', NULL, NULL, NULL, -384),
  ('00000000-0000-0000-0000-000000000000', 'q25', 's1', 'p25', NULL, 25, 'regular', 'waiting', 'booked', 'কোমরে ব্যথা, বসে থাকলে বাড়ে', 'Lower back pain, worse on sitting. No leg numbness reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -375),
  ('00000000-0000-0000-0000-000000000000', 'q26', 's1', 'p26', NULL, 26, 'regular', 'waiting', 'booked', 'ঠান্ডা লেগেছে, গলা ব্যথা', 'Cold and sore throat for 2 days. Can swallow food and water.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -366),
  ('00000000-0000-0000-0000-000000000000', 'q27', 's1', 'p27', NULL, 27, 'regular', 'cancelled', 'booked', 'মাথা ঘোরে আর দুর্বল লাগে', 'Dizziness and weakness for several days. Has not fainted.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, -25, -357),
  ('00000000-0000-0000-0000-000000000000', 'q28', 's1', 'p28', NULL, 28, 'regular', 'waiting', 'booked', 'Skin e chulkani, 10 din', 'Itchy skin rash for 10 days. No fever reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'approved', NULL, NULL, NULL, -348),
  ('00000000-0000-0000-0000-000000000000', 'q29', 's1', 'p29', NULL, 29, 'regular', 'waiting', 'booked', 'গ্যাস্ট্রিকের ব্যথা, খাওয়ার পর পেট জ্বলে', 'Upper stomach burning after meals for about a week. No vomiting or blood reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -339),
  ('00000000-0000-0000-0000-000000000000', 'q30', 's1', 'p30', NULL, 30, 'regular', 'waiting', 'booked', 'Pressure er oshudh shesh, abar dekhate chai', 'Blood pressure medicine finished; wants a review.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -330),
  ('00000000-0000-0000-0000-000000000000', 'q31', 's1', 'p31', NULL, 31, 'regular', 'waiting', 'booked', 'Hat pa jhim jhim kore', 'Tingling in hands and feet for a month. Known diabetic.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -321),
  ('00000000-0000-0000-0000-000000000000', 'q32', 's1', 'p32', NULL, 32, 'regular', 'waiting', 'booked', 'Diabetes er follow up, sugar ektu beshi', 'Diabetes follow-up. Says home sugar readings are a little high.', 'Shortened from the patient''s own words; no diagnosis added.', 'demo_logic', 'approved', NULL, NULL, NULL, -312),
  ('00000000-0000-0000-0000-000000000000', 'q33', 's1', 'p33', NULL, 33, 'regular', 'waiting', 'booked', 'Urine e jala pora', 'Burning when passing urine for 4 days. No fever reported.', 'Shortened from the patient''s own words; no diagnosis added.', 'ai', 'approved', NULL, NULL, NULL, -303),
  ('00000000-0000-0000-0000-000000000000', 'r01', 's1', 'p34', NULL, 1, 'report', 'waiting', 'report_lane', '', NULL, NULL, NULL, 'none', 'CBC and blood sugar report', NULL, NULL, -75),
  ('00000000-0000-0000-0000-000000000000', 'r02', 's1', 'p35', NULL, 2, 'report', 'waiting', 'report_lane', '', NULL, NULL, NULL, 'none', 'Chest X-ray report', NULL, NULL, -61),
  ('00000000-0000-0000-0000-000000000000', 'r03', 's1', 'p36', NULL, 3, 'report', 'waiting', 'report_lane', '', NULL, NULL, NULL, 'none', 'Urine R/E report', NULL, NULL, -47),
  ('00000000-0000-0000-0000-000000000000', 'r04', 's1', 'p37', NULL, 4, 'report', 'waiting', 'report_lane', '', NULL, NULL, NULL, 'none', 'Lipid profile report', NULL, NULL, -33),
  ('00000000-0000-0000-0000-000000000000', 'r05', 's1', 'p38', NULL, 5, 'report', 'waiting', 'report_lane', '', NULL, NULL, NULL, 'none', 'Ultrasound (abdomen) report', NULL, NULL, -19);

INSERT INTO public.waitlist_entries (demo_id, id, doctor_id, patient_id, booked_by, complaint, status, offered_serial, offered_min, created_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'w01', 'd1', 'p39', NULL, 'গ্যাস্ট্রিকের ব্যথা, খাওয়ার পর পেট জ্বলে', 'waiting', NULL, NULL, -2400),
  ('00000000-0000-0000-0000-000000000000', 'w02', 'd1', 'p40', 'p15', 'Diabetes er follow up, sugar ektu beshi', 'waiting', NULL, NULL, -2090),
  ('00000000-0000-0000-0000-000000000000', 'w03', 'd1', 'p41', NULL, 'ঘুম হয় না, বুক ধড়ফড় করে', 'waiting', NULL, NULL, -1780),
  ('00000000-0000-0000-0000-000000000000', 'w04', 'd1', 'p42', NULL, 'ঠান্ডা লেগেছে, গলা ব্যথা', 'waiting', NULL, NULL, -1470),
  ('00000000-0000-0000-0000-000000000000', 'w05', 'd1', 'p43', NULL, 'গ্যাস্ট্রিকের ব্যথা, খাওয়ার পর পেট জ্বলে', 'waiting', NULL, NULL, -1160),
  ('00000000-0000-0000-0000-000000000000', 'w06', 'd1', 'p44', NULL, 'Diabetes er follow up, sugar ektu beshi', 'waiting', NULL, NULL, -850);

INSERT INTO public.followups (demo_id, id, patient_id, doctor_id, visit_reason, visit_min, status, feeling, new_problem, taking_medicine, ai_summary, ai_reason, ai_source, summary_status, doctor_reply, answered_min, replied_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'f01', 'p15', 'd1', 'Fever and cough', -10080, 'due', NULL, NULL, NULL, NULL, NULL, NULL, 'none', NULL, NULL, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f02', 'p45', 'd1', 'Chest infection', -10080, 'answered', 'worse', 'শ্বাস নিতে একটু কষ্ট হয়, কাশি বেড়েছে', true, 'Feels worse after 7 days. New: cough increased and mild effort to breathe. Taking the medicine.', 'Answer is "worse" with a new breathing complaint, so it is placed first.', 'ai', 'pending', NULL, -190, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f03', 'p46', 'd1', 'High blood pressure', -10080, 'answered', 'worse', 'Matha betha ar chokhe jhapsha dekhi', false, 'Feels worse. New: headache and blurred vision. Not taking the medicine regularly.', 'Answer is "worse" and the medicine was stopped.', 'ai', 'approved', NULL, -260, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f04', 'p47', 'd1', 'Stomach pain', -10080, 'answered', 'worse', 'Vomiting twice yesterday', true, 'Feels worse. New: vomited twice yesterday. Taking the medicine.', 'Answer is "worse" with a new problem.', 'demo_logic', 'approved', NULL, -330, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f05', 'p48', 'd1', 'Knee pain', -10080, 'answered', 'same', '', true, 'No change after 7 days. No new problem. Taking the medicine.', 'Answer is "same" with no new problem.', 'ai', 'approved', NULL, -400, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f06', 'p49', 'd1', 'Diabetes review', -10080, 'answered', 'same', 'পায়ে একটু ঝিমঝিম', true, 'No change. New: slight tingling in the feet. Taking the medicine.', 'Answer is "same" but a new problem was written.', 'ai', 'approved', 'call_me', -520, -300),
  ('00000000-0000-0000-0000-000000000000', 'f07', 'p50', 'd1', 'Skin rash', -10080, 'answered', 'same', '', false, 'No change. No new problem. Not taking the medicine.', 'Answer is "same" and the medicine was stopped.', 'ai', 'approved', NULL, -610, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f08', 'p51', 'd1', 'Back pain', -10080, 'answered', 'same', '', true, 'No change after 7 days. No new problem. Taking the medicine.', 'Answer is "same" with no new problem.', 'demo_logic', 'approved', NULL, -700, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f09', 'p52', 'd1', 'Fever', -10080, 'answered', 'better', '', true, 'Feels better. No new problem. Taking the medicine.', 'Answer is "better" with no new problem.', 'ai', 'approved', 'continue', -800, -420),
  ('00000000-0000-0000-0000-000000000000', 'f10', 'p53', 'd1', 'Urine infection', -10080, 'answered', 'better', '', true, 'Feels better. No new problem. Taking the medicine.', 'Answer is "better" with no new problem.', 'ai', 'approved', 'continue', -900, -430),
  ('00000000-0000-0000-0000-000000000000', 'f11', 'p54', 'd1', 'Sore throat', -10080, 'answered', 'better', '', true, 'Feels better. No new problem. Taking the medicine.', 'Answer is "better" with no new problem.', 'ai', 'approved', NULL, -1000, NULL),
  ('00000000-0000-0000-0000-000000000000', 'f12', 'p55', 'd1', 'Gastric pain', -10080, 'answered', 'better', 'একটু দুর্বল লাগে', true, 'Feels better. New: mild weakness. Taking the medicine.', 'Answer is "better" but a new problem was written.', 'ai', 'approved', NULL, -1100, NULL);

INSERT INTO public.ai_agents (demo_id, id, name, kind, purpose, role_text, inputs, outputs, limits, human_point, uses_live_ai, prompt, last_activity_min, sort) VALUES
  ('00000000-0000-0000-0000-000000000000', 'coordinator', 'Coordinator Agent', 'coordinator', 'Receives every request and passes it to the right specialist agent.', 'Reads what kind of request arrived (booking text, queue change, report ready, follow-up answer, question) and routes it. It does no medical reasoning of its own.', 'Request type, who sent it, the patient and chamber it belongs to.', 'A routing record naming the specialist agent, written to the AI decision log.', 'Cannot change the queue, cannot message patients, cannot answer medical questions.', 'Never asks for approval for routine routing; it hands over to a human when no specialist fits.', false, 'You are the Coordinator for Niramoy. Classify each request as intake, queue, report, follow_up or knowledge and pass it on. Log every routing. If no specialist fits, hand over to the chamber assistant.', -4, 0),
  ('00000000-0000-0000-0000-000000000000', 'intake', 'Intake Agent', 'specialist', 'Turns the patient''s own words (Bangla, Banglish or English) into a short summary for the doctor.', 'Shortens and translates the complaint into two plain English sentences a doctor can read in five seconds.', 'The patient''s free-text complaint and age.', 'A two-sentence summary, one-sentence reason and a confidence value.', 'Never names a disease, never suggests a test or medicine, never drops a symptom the patient wrote.', 'The chamber assistant approves, edits or rejects every summary before the doctor relies on it.', true, 'You are the Intake Agent for a doctor''s chamber in Bangladesh. The patient writes in Bangla, Banglish or English. Write a summary of at most two short English sentences using only what the patient said: main complaint, how long, and anything they said makes it better or worse. Never diagnose, never prescribe and never change a medicine. If the text mentions an emergency sign, say so and stop.', -6, 1),
  ('00000000-0000-0000-0000-000000000000', 'queue', 'Queue Agent', 'specialist', 'Estimates each patient''s waiting time and explains it in one sentence.', 'Calculates a time range for every waiting patient from the average visit length tonight, the doctor''s delay and the no-show rate.', 'Finished visits tonight, the doctor''s status and delay, patients ahead, no-shows.', 'A time range, a "leave home at" time and a one-sentence reason.', 'Uses arithmetic only, never promises an exact time, never reorders patients by itself.', 'The assistant decides every Next, Skip, No-show and delay; the agent only recalculates.', false, 'Estimate = time the doctor is free + patients ahead x average visit length tonight x (1 - no-show rate). Show a range, never a single minute. Explain in one sentence which numbers were used.', -4, 2),
  ('00000000-0000-0000-0000-000000000000', 'report', 'Report Agent', 'specialist', 'Warns when reports are ready but the doctor is due to leave soon.', 'Compares the time the report lane would be reached with the doctor''s leaving time and raises a warning early.', 'Report lane length, expected finishing time of the regular queue, doctor''s leaving time.', 'A warning with a suggested action (see report patients first).', 'Never reads or interprets a report, never tells a patient what the result means.', 'The assistant approves or rejects the suggestion to move report patients forward.', false, 'If the report lane would be reached less than the safety margin before the doctor leaves, warn the assistant and suggest calling report patients first. Never interpret a report.', -15, 3),
  ('00000000-0000-0000-0000-000000000000', 'followup', 'Follow-up Agent', 'specialist', 'Summarises 7-day answers and puts worrying ones first.', 'Reads the three follow-up answers and writes one line for the doctor, with "worse" answers ranked first.', 'Feeling (better, same, worse), any new problem in the patient''s words, medicine taken or not.', 'A one-line summary, a one-sentence reason and a priority.', 'Never advises the patient, never changes a medicine, never closes a follow-up by itself.', 'The doctor approves the summary and chooses the reply: continue, call me, or come back.', true, 'You are the Follow-up Agent. From the three answers write one short English line for the doctor: how the patient feels after 7 days, any new problem in plain words, and whether the medicine is being taken. Never diagnose, never prescribe and never change a medicine. If the text mentions an emergency sign, say so and stop.', -190, 4),
  ('00000000-0000-0000-0000-000000000000', 'knowledge', 'Knowledge Agent', 'specialist', 'Answers questions about the chamber and the app from the knowledge base only.', 'Finds the matching knowledge base document and answers in the language of the question, naming the document used.', 'The question (Bangla, Banglish or English) and the matching documents.', 'A short answer, the document used, or "I do not know" with a next step.', 'Answers only from the documents, never gives medical advice, says so when nothing matches.', 'Symptoms are never answered; the patient is offered a serial after the emergency check.', true, 'You are the Knowledge Agent for Niramoy. Answer only from the documents given, in the same language as the question (Bangla, Banglish or English), in at most three short sentences. If the documents do not contain the answer, say you do not know. Never diagnose, never prescribe and never change a medicine. If the text mentions an emergency sign, say so and stop.', -48, 5);

INSERT INTO public.ai_decisions (demo_id, id, agent_id, subject, input, output, reason, confidence, source, status, decided_by, ref_type, ref_id, at_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'ai01', 'intake', 'Summary for serial 12', '3 din dhore jor ar kashi, rate jor bere jay', 'Fever and cough for 3 days, fever higher at night. No breathing trouble reported.', 'Shortened from the patient''s own words; no diagnosis added.', 0.86, 'demo_logic', 'approved', 'Shahin Alam (assistant)', 'queue_entry', 'q12', -492),
  ('00000000-0000-0000-0000-000000000000', 'ai02', 'intake', 'Summary for serial 13', 'কোমরে ব্যথা, বসে থাকলে বাড়ে', 'Lower back pain, worse on sitting. No leg numbness reported.', 'Shortened from the patient''s own words; no diagnosis added.', 0.86, 'ai', 'approved', 'Shahin Alam (assistant)', 'queue_entry', 'q13', -483),
  ('00000000-0000-0000-0000-000000000000', 'ai03', 'intake', 'Summary for serial 14', 'ঠান্ডা লেগেছে, গলা ব্যথা', 'Cold and sore throat for 2 days. Can swallow food and water.', 'Shortened from the patient''s own words; no diagnosis added.', 0.86, 'ai', 'approved', 'Shahin Alam (assistant)', 'queue_entry', 'q14', -474),
  ('00000000-0000-0000-0000-000000000000', 'ai04', 'intake', 'Summary for serial 15', '3 din dhore jor ar kashi, rate jor bere jay', 'Fever and cough for 3 days, fever higher at night. No breathing trouble reported.', 'Shortened from the patient''s own words; no diagnosis added.', 0.86, 'ai', 'approved', 'Shahin Alam (assistant)', 'queue_entry', 'q15', -465),
  ('00000000-0000-0000-0000-000000000000', 'ai05', 'intake', 'Summary for serial 17', 'গ্যাস্ট্রিকের ব্যথা, খাওয়ার পর পেট জ্বলে', 'Upper stomach burning after meals for about a week. No vomiting or blood reported.', 'Shortened from the patient''s own words; no diagnosis added.', 0.86, 'ai', 'approved', 'Shahin Alam (assistant)', 'queue_entry', 'q17', -447),
  ('00000000-0000-0000-0000-000000000000', 'ai06', 'intake', 'Summary for serial 18', 'Pressure er oshudh shesh, abar dekhate chai', 'Blood pressure medicine finished; wants a review.', 'Assistant added the duration the patient gave by phone.', 0.71, 'ai', 'edited', 'Shahin Alam (assistant)', 'queue_entry', 'q18', -438),
  ('00000000-0000-0000-0000-000000000000', 'ai07', 'intake', 'Summary for serial 16', 'Skin e chulkani, 10 din', 'Itchy skin rash for 10 days. No fever reported.', 'Shortened from the patient''s own words; no diagnosis added.', 0.82, 'demo_logic', 'pending', NULL, 'queue_entry', 'q16', -456),
  ('00000000-0000-0000-0000-000000000000', 'ai08', 'intake', 'Summary for serial 20', 'Diabetes er follow up, sugar ektu beshi', 'Diabetes follow-up. Says home sugar readings are a little high.', 'Shortened from the patient''s own words; no diagnosis added.', 0.82, 'demo_logic', 'pending', NULL, 'queue_entry', 'q20', -420),
  ('00000000-0000-0000-0000-000000000000', 'ai09', 'intake', 'Summary for serial 24', '3 din dhore jor ar kashi, rate jor bere jay', 'Fever and cough for 3 days, fever higher at night. No breathing trouble reported.', 'Shortened from the patient''s own words; no diagnosis added.', 0.82, 'demo_logic', 'pending', NULL, 'queue_entry', 'q24', -384),
  ('00000000-0000-0000-0000-000000000000', 'ai10', 'coordinator', 'Booking text routed', 'New booking with free text (serial 16)', 'Passed to Intake Agent', 'Request type matched this specialist.', 0.97, 'demo_logic', 'logged', 'Coordinator (automatic)', NULL, NULL, -456),
  ('00000000-0000-0000-0000-000000000000', 'ai11', 'coordinator', 'Delay routed', 'Doctor marked 20 minutes late', 'Passed to Queue Agent', 'Request type matched this specialist.', 0.97, 'demo_logic', 'logged', 'Coordinator (automatic)', NULL, NULL, -90),
  ('00000000-0000-0000-0000-000000000000', 'ai12', 'coordinator', 'Follow-up answer routed', '7-day answer received from Ayesha Siddika', 'Passed to Follow-up Agent', 'Request type matched this specialist.', 0.97, 'demo_logic', 'logged', 'Coordinator (automatic)', NULL, NULL, -190),
  ('00000000-0000-0000-0000-000000000000', 'ai13', 'coordinator', 'Question routed', '"serial kokhon pabo?"', 'Passed to Knowledge Agent', 'Request type matched this specialist.', 0.97, 'demo_logic', 'logged', 'Coordinator (automatic)', NULL, NULL, -48),
  ('00000000-0000-0000-0000-000000000000', 'ai14', 'queue', 'Estimates recalculated', 'Doctor late by 20 minutes; 33 booked', 'All 33 estimates moved 20 minutes later', 'The doctor''s delay is added to every waiting patient.', 0.9, 'demo_logic', 'logged', 'Queue Agent (automatic)', 'session', 's1', -90),
  ('00000000-0000-0000-0000-000000000000', 'ai15', 'queue', 'Estimates recalculated', 'Serial 6 marked no-show', 'Patients after serial 6 moved about 7 minutes earlier', 'One fewer visit ahead of them.', 0.88, 'demo_logic', 'logged', 'Queue Agent (automatic)', 'session', 's1', -34),
  ('00000000-0000-0000-0000-000000000000', 'ai16', 'queue', 'Estimates recalculated', 'Serial 27 cancelled', 'Serials 28 to 33 moved about 7 minutes earlier; freed serial shown to assistant', 'A cancelled serial removes one visit.', 0.88, 'demo_logic', 'logged', 'Queue Agent (automatic)', 'session', 's1', -25),
  ('00000000-0000-0000-0000-000000000000', 'ai17', 'queue', 'Average visit length updated', '9 finished visits tonight', 'Average visit is 7 minutes', 'Mean of finished visit lengths tonight.', 0.92, 'demo_logic', 'logged', 'Queue Agent (automatic)', 'session', 's1', -4),
  ('00000000-0000-0000-0000-000000000000', 'ai18', 'report', 'Report lane check', '2 reports waiting; doctor leaves 10:45 PM', 'No warning needed', 'Report lane would be reached 50 minutes before the doctor leaves.', 0.8, 'demo_logic', 'logged', 'Report Agent (automatic)', 'session', 's1', -61),
  ('00000000-0000-0000-0000-000000000000', 'ai19', 'report', 'Report lane check', '4 reports waiting; doctor leaves 10:45 PM', 'No warning needed', 'Report lane would be reached 26 minutes before the doctor leaves.', 0.78, 'demo_logic', 'logged', 'Report Agent (automatic)', 'session', 's1', -33),
  ('00000000-0000-0000-0000-000000000000', 'ai20', 'followup', 'Follow-up summary: Ayesha Siddika', 'worse; "শ্বাস নিতে একটু কষ্ট হয়, কাশি বেড়েছে"; taking medicine', 'Feels worse after 7 days. New: cough increased and mild effort to breathe. Taking the medicine.', 'Answer is "worse" with a new breathing complaint, so it is placed first.', 0.84, 'ai', 'pending', NULL, 'followup', 'f02', -190),
  ('00000000-0000-0000-0000-000000000000', 'ai21', 'followup', 'Follow-up summary: Harun Talukder', 'worse; "Matha betha ar chokhe jhapsha dekhi"; not taking medicine', 'Feels worse. New: headache and blurred vision. Not taking the medicine regularly.', 'Answer is "worse" and the medicine was stopped.', 0.87, 'ai', 'approved', 'Dr. Farhana Rahman', 'followup', 'f03', -260),
  ('00000000-0000-0000-0000-000000000000', 'ai22', 'followup', 'Follow-up summary: Nargis Akter', 'worse; "Vomiting twice yesterday"; taking medicine', 'Feels worse. New: vomited twice yesterday. Taking the medicine.', 'Answer is "worse" with a new problem.', 0.75, 'demo_logic', 'approved', 'Dr. Farhana Rahman', 'followup', 'f04', -330),
  ('00000000-0000-0000-0000-000000000000', 'ai23', 'followup', 'Follow-up summary: Shefali Rani Das', 'same; "পায়ে একটু ঝিমঝিম"; taking medicine', 'No change. New: slight tingling in the feet. Taking the medicine.', 'Answer is "same" but a new problem was written.', 0.83, 'ai', 'approved', 'Dr. Farhana Rahman', 'followup', 'f06', -520),
  ('00000000-0000-0000-0000-000000000000', 'ai24', 'followup', 'Follow-up summary: Ismail Gazi', 'same; no new problem; not taking medicine', 'Patient is stable.', 'Summary left out that the medicine was stopped, so the doctor rejected it.', 0.52, 'ai', 'rejected', 'Dr. Farhana Rahman', 'followup', 'f07', -610),
  ('00000000-0000-0000-0000-000000000000', 'ai25', 'knowledge', 'Answer: "serial kokhon pabo?"', 'serial kokhon pabo?', 'Your time is shown on the Live queue card as a range, and it updates when the assistant calls the next patient.', 'Matched document "How the live queue and time estimate work".', 0.81, 'ai', 'logged', 'Knowledge Agent (automatic)', 'kb_doc', 'k01', -48);

INSERT INTO public.kb_docs (demo_id, id, title, title_bn, body, tags, updated_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'k01', 'How the live queue and time estimate work', 'লাইভ সিরিয়াল ও সময়ের হিসাব কীভাবে কাজ করে', 'The Live queue card shows the serial being seen now and your own serial. Your time is a range, not one minute. It is calculated from the average visit length tonight, how late the doctor is, and how many patients did not come. When the assistant taps Next, Skip, No-show or Doctor is late, every time updates at once. "Leave home at" is your earliest time minus your travel time and a five minute margin.', 'live queue serial time estimate wait waiting kokhon koto somoy koto khon amar serial opekkha deri সিরিয়াল সময় কখন কতক্ষণ অপেক্ষা দেরি বাসা থেকে বের leave home', -2880),
  ('00000000-0000-0000-0000-000000000000', 'k02', 'Booking a serial and joining the waitlist', 'সিরিয়াল নেওয়া ও ওয়েটলিস্টে যোগ দেওয়া', 'Choose your doctor and write your problem in your own words. If the doctor has a free serial you get a serial number. If the doctor is full, tap "Join waitlist". When another patient cancels, the assistant offers the freed serial to a waiting patient with one tap. You then see the offer at the top of your screen and can accept or decline it. One person can book for a family member.', 'book booking serial waitlist full free cancel offer family serial nite chai book korbo waitlist jog সিরিয়াল বুক নিতে চাই ওয়েটলিস্ট খালি বাতিল পরিবার', -3480),
  ('00000000-0000-0000-0000-000000000000', 'k03', 'Report fast lane', 'রিপোর্ট ফাস্ট লেন', 'If your test reports are ready on the same evening, join the report lane instead of taking a new serial. Report visits are short, about three minutes. The assistant calls report patients between regular patients. If the doctor is due to leave soon, the assistant gets a warning and can call report patients first. Bring the printed report and the prescription from your visit.', 'report test lab fast lane ready x-ray blood report dekhabo report ready report niye asbo রিপোর্ট টেস্ট পরীক্ষা দেখাবো ফাস্ট লেন তৈরি', -4080),
  ('00000000-0000-0000-0000-000000000000', 'k04', '7-day follow-up', '৭ দিনের ফলো-আপ', 'Seven days after your visit the app asks three questions: are you better, the same or worse; is there any new problem; are you taking the medicine. It takes less than a minute and you do not need to travel. "Worse" answers go to the top of the doctor''s list. The doctor replies with one of three messages: continue, call me, or come back.', 'follow up followup 7 day seven days better same worse medicine reply sat din por oshudh khacchi valo kharap ফলো-আপ সাত দিন ভালো খারাপ একই ওষুধ উত্তর', -4680),
  ('00000000-0000-0000-0000-000000000000', 'k05', 'Emergency signs: go to hospital now', 'জরুরি লক্ষণ: এখনই হাসপাতালে যান', 'Niramoy is not for emergencies. If there is severe chest pain, trouble breathing, heavy bleeding, fainting, a fit, sudden weakness of one side, or a very sick child who cannot drink, go to the nearest hospital now or call 999. Do not wait for a serial. The nearest government hospital in Barishal is Sher-e-Bangla Medical College Hospital.', 'emergency chest pain breathing bleeding faint 999 hospital joruri buke betha shash kosto rokto ogyan জরুরি বুকে ব্যথা শ্বাসকষ্ট রক্তপাত অজ্ঞান হাসপাতাল', -5280),
  ('00000000-0000-0000-0000-000000000000', 'k06', 'Fees and payment', 'ফি ও পেমেন্ট', 'The doctor''s fee is shown on the booking screen in taka (৳). In this demo: ৳600 for Dr. Farhana Rahman, ৳500 for Dr. Kamrul Hasan and ৳700 for Dr. Nusrat Jahan. A report visit within 7 days is ৳100. The fee is paid at the chamber. Mobile payment is shown in Sandbox mode only and takes no real money. Joining the waitlist is free.', 'fee fees payment taka price cost bkash nagad visit koto taka fee koto dam ফি টাকা কত খরচ পেমেন্ট বিকাশ নগদ ভিজিট ৳', -5880),
  ('00000000-0000-0000-0000-000000000000', 'k07', 'Chamber hours and places', 'চেম্বারের সময় ও ঠিকানা', 'Sadar Road Chamber, Sadar Road, Barishal: Dr. Farhana Rahman (Medicine) sits from 6:30 PM to 10:45 PM, Saturday to Thursday. Dr. Kamrul Hasan (Child health) sits from 6:00 PM to 9:30 PM. Rupatali Health Point, Rupatali Bus Stand Road, Barishal: Dr. Nusrat Jahan (Gynaecology) sits from 6:30 PM to 10:00 PM. Chambers are closed on Friday.', 'hours time open close address location where friday chamber kothay kokhon khola bondho thikana doctor kokhon bosen চেম্বার কোথায় কখন খোলা বন্ধ ঠিকানা শুক্রবার বসেন', -6480),
  ('00000000-0000-0000-0000-000000000000', 'k08', 'What to bring to the chamber', 'চেম্বারে কী আনবেন', 'Bring your old prescriptions, all test reports, the medicines you take now (or their strips), and your phone with the serial showing. Come with one family member if you are weak. Arrive ten minutes before the earliest time in your range.', 'bring prescription old report medicine what to bring ki ki ante hobe sathe ki nibo কী আনতে হবে সাথে প্রেসক্রিপশন পুরনো রিপোর্ট', -7080),
  ('00000000-0000-0000-0000-000000000000', 'k09', 'Privacy, consent and what the AI remembers', 'গোপনীয়তা, সম্মতি ও এআই কী মনে রাখে', 'With your consent Niramoy remembers your language, travel time and past visits so you do not type them again. You can see every remembered item under "See what AI remembers" and delete all of it with "Delete my memory". Phone numbers are shown masked. The AI never diagnoses, never prescribes and never changes a medicine; a doctor or assistant approves every AI suggestion.', 'privacy consent memory delete data remember ai gopon tottho muche felte chai mone rakhe গোপনীয়তা সম্মতি তথ্য মুছে মনে রাখে ডেটা', -7680),
  ('00000000-0000-0000-0000-000000000000', 'k10', 'Cancelling or changing a serial', 'সিরিয়াল বাতিল বা পরিবর্তন', 'If you cannot come, tap "Cancel my serial" on the Live queue card as early as you can. Your serial is then offered to a patient on the waitlist. If you are skipped because you were not present, tell the assistant when you arrive and you will be called after the current patient. A serial marked no-show cannot be used again the same evening.', 'cancel change skip no-show late miss serial batil korte chai aste parbo na deri hobe বাতিল পরিবর্তন আসতে পারব না দেরি স্কিপ', -8280);

INSERT INTO public.automations (demo_id, id, name, trigger_text, action_text, sample_message, enabled, sort) VALUES
  ('00000000-0000-0000-0000-000000000000', 'a1', 'Doctor is late: tell waiting patients', 'When the assistant marks the doctor late', 'Send every waiting patient an SMS with the new time range', 'Niramoy: Dr. Farhana Rahman is running late. Your new time is 8:35 to 8:47 PM. Leave home at 8:20 PM.', true, 1),
  ('00000000-0000-0000-0000-000000000000', 'a2', 'Serial cancelled: alert the assistant', 'When a booked serial is cancelled', 'Show the freed serial on the assistant screen and tell the first waitlist patient to keep the phone near', 'Niramoy: A serial may open tonight with Dr. Farhana Rahman. Keep your phone near; the chamber will offer it to you.', true, 2),
  ('00000000-0000-0000-0000-000000000000', 'a3', 'Report ready: invite to the report lane', 'When a patient says the reports are ready', 'Send the report lane number and the doctor''s leaving time', 'Niramoy: You are R3 in the report lane tonight. The doctor leaves at 10:45 PM. Bring the printed report.', true, 3),
  ('00000000-0000-0000-0000-000000000000', 'a4', 'Seven days after a visit: ask three questions', 'When seven days have passed since a visit', 'Send the three follow-up questions to the patient', 'Niramoy: 7 days since your visit. Are you better, the same or worse? Answer in the app; it takes one minute.', true, 4),
  ('00000000-0000-0000-0000-000000000000', 'a5', 'Follow-up says "worse": alert the doctor', 'When a follow-up answer is "worse"', 'Move the patient to the top of the doctor''s follow-up list and send the doctor an alert', 'Niramoy: A patient reports feeling worse after 7 days. Open the follow-up list.', true, 5);

INSERT INTO public.automation_runs (demo_id, id, automation_id, at_min, mode, result, detail) VALUES
  ('00000000-0000-0000-0000-000000000000', 'ar01', 'a1', -90, 'live', 'ok', '32 SMS queued in Sandbox: doctor 20 minutes late'),
  ('00000000-0000-0000-0000-000000000000', 'ar02', 'a2', -25, 'live', 'ok', 'Freed serial 27 shown; SMS queued in Sandbox to Zohra Begum'),
  ('00000000-0000-0000-0000-000000000000', 'ar03', 'a3', -75, 'live', 'ok', 'SMS queued in Sandbox to Yunus Ali (R1)'),
  ('00000000-0000-0000-0000-000000000000', 'ar04', 'a3', -61, 'live', 'ok', 'SMS queued in Sandbox to Bilkis Begum (R2)'),
  ('00000000-0000-0000-0000-000000000000', 'ar05', 'a4', -720, 'live', 'ok', '12 follow-up questions queued in Sandbox'),
  ('00000000-0000-0000-0000-000000000000', 'ar06', 'a5', -190, 'live', 'ok', 'Ayesha Siddika moved to top of follow-up list'),
  ('00000000-0000-0000-0000-000000000000', 'ar07', 'a5', -260, 'live', 'ok', 'Harun Talukder moved to top of follow-up list');

INSERT INTO public.sms_outbox (demo_id, id, to_name, to_masked, body, reason, at_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'sm01', 'All waiting patients (32)', '017*****...', 'Niramoy: Dr. Farhana Rahman is 20 minutes late tonight. Open the app for your new time.', 'Doctor is late', -90),
  ('00000000-0000-0000-0000-000000000000', 'sm02', 'Zohra Begum', '018*****554', 'Niramoy: A serial may open tonight with Dr. Farhana Rahman. Keep your phone near.', 'Serial cancelled', -25),
  ('00000000-0000-0000-0000-000000000000', 'sm03', 'Yunus Ali', '019*****869', 'Niramoy: You are R1 in the report lane tonight. The doctor leaves at 10:45 PM.', 'Report ready', -75),
  ('00000000-0000-0000-0000-000000000000', 'sm04', 'Rahima Begum', '017*****123', 'Niramoy: 7 days since your visit. Are you better, the same or worse? Answer in the app.', '7-day follow-up', -720);

INSERT INTO public.memory_items (demo_id, id, patient_id, kind, content, at_min) VALUES
  ('00000000-0000-0000-0000-000000000000', 'm01', 'p15', 'preference', 'Prefers Bangla on patient screens', -10080),
  ('00000000-0000-0000-0000-000000000000', 'm02', 'p15', 'preference', 'Travel time from home (Charbaria) to Sadar Road Chamber: about 10 minutes', -10080),
  ('00000000-0000-0000-0000-000000000000', 'm03', 'p15', 'past_record', 'Visited Dr. Farhana Rahman 7 days ago for fever and cough', -10080),
  ('00000000-0000-0000-0000-000000000000', 'm04', 'p15', 'past_record', 'Books serials for her husband Abdul Karim as well', -2090);

INSERT INTO public.audit_log (demo_id, id, at_min, actor, role, area, action, detail) VALUES
  ('00000000-0000-0000-0000-000000000000', 'au01', -2090, 'Rahima Begum', 'patient', 'waitlist', 'Joined waitlist', 'For Abdul Karim with Dr. Farhana Rahman'),
  ('00000000-0000-0000-0000-000000000000', 'au02', -1440, 'Dr. Nusrat Jahan', 'doctor', 'approvals', 'Chamber application sent', 'Rupatali Health Point awaits admin approval'),
  ('00000000-0000-0000-0000-000000000000', 'au03', -720, 'Automation', 'system', 'followup', 'Follow-up questions sent', '12 patients, Sandbox SMS'),
  ('00000000-0000-0000-0000-000000000000', 'au04', -610, 'Dr. Farhana Rahman', 'doctor', 'ai', 'Rejected AI suggestion', 'Follow-up summary for Ismail Gazi left out stopped medicine'),
  ('00000000-0000-0000-0000-000000000000', 'au05', -520, 'Dr. Farhana Rahman', 'doctor', 'ai', 'Approved AI suggestion', 'Follow-up summary for Shefali Rani Das'),
  ('00000000-0000-0000-0000-000000000000', 'au06', -492, 'Shahin Alam', 'assistant', 'ai', 'Approved AI suggestion', 'Intake summary for serial 12'),
  ('00000000-0000-0000-0000-000000000000', 'au07', -483, 'Shahin Alam', 'assistant', 'ai', 'Approved AI suggestion', 'Intake summary for serial 13'),
  ('00000000-0000-0000-0000-000000000000', 'au08', -474, 'Shahin Alam', 'assistant', 'ai', 'Approved AI suggestion', 'Intake summary for serial 14'),
  ('00000000-0000-0000-0000-000000000000', 'au09', -465, 'Shahin Alam', 'assistant', 'ai', 'Approved AI suggestion', 'Intake summary for serial 15'),
  ('00000000-0000-0000-0000-000000000000', 'au10', -447, 'Shahin Alam', 'assistant', 'ai', 'Approved AI suggestion', 'Intake summary for serial 17'),
  ('00000000-0000-0000-0000-000000000000', 'au11', -438, 'Shahin Alam', 'assistant', 'ai', 'Edited AI suggestion', 'Intake summary for serial 18'),
  ('00000000-0000-0000-0000-000000000000', 'au12', -430, 'Dr. Farhana Rahman', 'doctor', 'followup', 'Replied to follow-up', '"Continue" sent to Morsheda Khanam'),
  ('00000000-0000-0000-0000-000000000000', 'au13', -420, 'Dr. Farhana Rahman', 'doctor', 'followup', 'Replied to follow-up', '"Continue" sent to Sukumar Biswas'),
  ('00000000-0000-0000-0000-000000000000', 'au14', -330, 'Dr. Farhana Rahman', 'doctor', 'ai', 'Approved AI suggestion', 'Follow-up summary for Nargis Akter'),
  ('00000000-0000-0000-0000-000000000000', 'au15', -300, 'Dr. Farhana Rahman', 'doctor', 'followup', 'Replied to follow-up', '"Call me" sent to Shefali Rani Das'),
  ('00000000-0000-0000-0000-000000000000', 'au16', -260, 'Dr. Farhana Rahman', 'doctor', 'ai', 'Approved AI suggestion', 'Follow-up summary for Harun Talukder'),
  ('00000000-0000-0000-0000-000000000000', 'au17', -190, 'Ayesha Siddika', 'patient', 'followup', 'Answered 7-day follow-up', 'Feeling worse; moved to top of doctor list'),
  ('00000000-0000-0000-0000-000000000000', 'au18', -150, 'Tanvir Ahmed', 'admin', 'admin', 'Edited knowledge base document', '"Fees and payment" updated'),
  ('00000000-0000-0000-0000-000000000000', 'au19', -120, 'Tanvir Ahmed', 'admin', 'admin', 'Checked AI agents', 'All six agents switched on'),
  ('00000000-0000-0000-0000-000000000000', 'au20', -95, 'Shahin Alam', 'assistant', 'queue', 'Opened tonight''s session', 'Dr. Farhana Rahman, 33 serials booked'),
  ('00000000-0000-0000-0000-000000000000', 'au21', -90, 'Shahin Alam', 'assistant', 'queue', 'Marked doctor late', '20 minutes; all estimates moved'),
  ('00000000-0000-0000-0000-000000000000', 'au22', -75, 'Yunus Ali', 'patient', 'report', 'Joined report lane', 'R1: CBC and blood sugar report'),
  ('00000000-0000-0000-0000-000000000000', 'au23', -70, 'Shahin Alam', 'assistant', 'queue', 'Doctor arrived', 'Called serial 1'),
  ('00000000-0000-0000-0000-000000000000', 'au24', -64, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 1 done, serial 2 called'),
  ('00000000-0000-0000-0000-000000000000', 'au25', -61, 'Bilkis Begum', 'patient', 'report', 'Joined report lane', 'R2: Chest X-ray report'),
  ('00000000-0000-0000-0000-000000000000', 'au26', -56, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 2 done, serial 3 called'),
  ('00000000-0000-0000-0000-000000000000', 'au27', -49, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 3 done, serial 4 called'),
  ('00000000-0000-0000-0000-000000000000', 'au28', -47, 'Motaleb Sikder', 'patient', 'report', 'Joined report lane', 'R3: Urine R/E report'),
  ('00000000-0000-0000-0000-000000000000', 'au29', -41, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 4 done, serial 5 called'),
  ('00000000-0000-0000-0000-000000000000', 'au30', -34, 'Shahin Alam', 'assistant', 'queue', 'Marked no-show', 'Serial 6 did not come; serial 7 called'),
  ('00000000-0000-0000-0000-000000000000', 'au31', -33, 'Rashida Khatun', 'patient', 'report', 'Joined report lane', 'R4: Lipid profile report'),
  ('00000000-0000-0000-0000-000000000000', 'au32', -27, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 7 done, serial 8 called'),
  ('00000000-0000-0000-0000-000000000000', 'au33', -25, 'Rina Akter', 'patient', 'queue', 'Cancelled serial', 'Serial 27 freed for the waitlist'),
  ('00000000-0000-0000-0000-000000000000', 'au34', -20, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 8 done, serial 9 called'),
  ('00000000-0000-0000-0000-000000000000', 'au35', -19, 'Faruk Howlader', 'patient', 'report', 'Joined report lane', 'R5: Ultrasound (abdomen) report'),
  ('00000000-0000-0000-0000-000000000000', 'au36', -12, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 9 done, serial 10 called'),
  ('00000000-0000-0000-0000-000000000000', 'au37', -10, 'Rahima Begum', 'patient', 'privacy', 'Viewed what AI remembers', '4 items shown'),
  ('00000000-0000-0000-0000-000000000000', 'au38', -6, 'Tanvir Ahmed', 'admin', 'admin', 'Viewed AI decision log', '25 decisions listed'),
  ('00000000-0000-0000-0000-000000000000', 'au39', -4, 'Shahin Alam', 'assistant', 'queue', 'Next patient', 'Serial 10 done, serial 11 called'),
  ('00000000-0000-0000-0000-000000000000', 'au40', -1, 'Rahima Begum', 'patient', 'queue', 'Opened live queue', 'Serial 15 with Dr. Farhana Rahman');
