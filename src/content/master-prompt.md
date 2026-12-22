Build a complete, working, publicly accessible web app called "Niramoy" (নিরাময়).
Challenge: AI Clinic and Patient Queue Platform for Small Towns in Bangladesh.

Work in one single run. Do not ask me questions. Make sensible decisions yourself and continue until every route listed here works.

1. THE STORY
Rahima lives in a village outside Barishal. Her doctor has no serial for four days. When she finally gets one, the assistant says "come at 8". The doctor arrives late and she is seen at 10. He orders tests, and by the time the reports are ready he has gone home. Seven days later her medicine is not helping, but travelling to the city again costs her family a day's income.
Niramoy fixes each of these moments, one by one.

2. WHO USES IT
- Patient (or a family member booking for them): often on a cheap phone, may prefer Bangla.
- Chamber assistant: runs the queue all evening and answers "when is my turn?" all day.
- Doctor: sees 30 to 35 patients in one evening and needs short, clear summaries.
- Platform admin: approves chambers, watches safety and AI activity.

3. PROBLEMS
1. The patient's own trusted doctor has no free serial for 3 to 4 days.
2. The given time is a guess, so patients wait 1 to 2 extra hours.
3. Test reports are ready after the doctor has left, so a second day is lost.
4. After 7 days of medicine, village patients cannot afford to return just to say how they feel.
5. The assistant manages everything by phone and paper.

4. CORE FEATURES (build these fully, with working buttons and saved data)
1. LIVE QUEUE (the main feature, make it excellent). Patient sees "Now serving 11, you are 15", an estimated time as a range, and "Leave home at ...". When the assistant taps Next, Doctor is late, Skip or No-show, every estimate updates immediately on the patient screen.
2. SMART WAITLIST. Patient joins a waitlist for their own doctor. When someone cancels, the assistant sees the freed serial and offers it to a waiting patient with one tap.
3. REPORT FAST LANE. A patient whose reports are ready joins a separate short queue for the same evening. The assistant sees a warning if the doctor is due to leave soon.
4. 7-DAY FOLLOW-UP. Seven days after a visit the patient answers 3 simple questions (better, same or worse, any new problem, taking the medicine or not). "Worse" answers rise to the top of the doctor's follow-up list. The doctor replies with: continue, call me, or come back.
5. ASSISTANT SCREEN. One screen for tonight: queue, waitlist, report lane, doctor status, and expected finishing time.

5. WHERE AI HELPS (4 agents, each visible in the app)
- Intake Agent: turns a patient's own words (Bangla, Banglish or English) into a short summary for the doctor.
- Queue Agent: estimates waiting time from the average visit length, the doctor's delay and no-shows, and shows the reason in one sentence.
- Report Agent: warns when a report is ready but the doctor is leaving soon.
- Follow-up Agent: summarises 7-day answers and puts worrying ones first.

6. SAFETY RULES
- AI never diagnoses, never prescribes and never changes a medicine. A doctor or assistant approves every AI suggestion.
- If a patient reports severe chest pain, trouble breathing, heavy bleeding, fainting or similar, show at once: "This may be an emergency. Go to the nearest hospital now or call 999." Do not put them in a normal queue first.
- Use invented patients only.

7. SAMPLE DATA
3 doctors, 2 chambers in Barishal, 1 assistant, 32 patients in tonight's queue, 6 on the waitlist, 5 in the report lane, 12 follow-ups (3 marked worse), 25 AI decisions, 40 audit log entries. The demo evening always starts at 8:00 PM on the demo clock, whatever the real time is, so every time shown makes sense for an evening chamber. Use realistic Bangladeshi names and masked phone numbers (017*****123).

8. LOOK AND FEEL
Calm and trustworthy: deep teal, warm white, one soft coral accent for warnings. Large text and big buttons. Bangla and English toggle for the home page and all patient screens. Works well on a small phone.
It must look like a polished, modern product, not a plain form: a strong hero with an illustration or phone mock-up of the live queue, clear icons, generous spacing, gentle motion when the queue moves, and no card left alone on a row. On the patient screen the most urgent item is always first: an offered serial, then the live turn, then a follow-up that is due, then booking. On the assistant screen the queue uses the full width, with buttons below the patient details so text is never squeezed into a narrow column. Admin sections use a side menu on desktop.

9. BUILD ORDER (follow exactly, so the most important parts exist even if the run stops early)
1. Database tables, sample data and shared layout
2. Home page, /demo-user and /demo-admin
3. /app with the main feature from section 4, then the other core features
4. All public product pages in section 12, with their full content
5. /admin
6. Final check in section 17
Fewer things that work are better than many that are half finished.

10. HOME PAGE
In 10 seconds a stranger must understand: the problem, who it is for, and what the app does. Include a headline about the problem, the story from section 1 in short form, the main feature shown with sample data, 3 steps of how it works, and two big buttons: "Try as User" and "Try as Admin". Link to every public product page in the footer.

11. DEMO ACCESS
/demo-user and /demo-admin each open the demo with one click. No email, no password, no login wall anywhere. Visitors can switch between every role in section 2 from a role switcher at the top. Add "Reset demo data" and a short guided tour on first visit that can be skipped. Each visitor changes only their own copy of the demo data.

12. PUBLIC PRODUCT PAGES (open to everyone; every page needs real, specific content about this product, never one or two lines)
- /presentation: 8 slides with next and previous buttons: problem, users, solution, live demo link, how AI helps, market, impact, next steps.
- /pitchdeck: investor-style deck, 11 slides: title, problem, solution, why now, product, market, traction plan, business model with example prices in taka, competition table, growth to other countries, investment ask.
- /architecture: a system diagram built in HTML/CSS (browser, app, database, AI agents and sub-agents, knowledge base, integrations, human approval), then technical, infrastructure, AI, agent and integration layers, the main data flow in numbered steps, and how it scales from 1 town to 1 million users.
- /data: data sources, APIs, ingestion steps, every table with fields, purpose and whether it holds personal data, relationships, the lineage of one real record from input to AI suggestion to human decision, knowledge base contents, and how long data is kept.
- /security: authentication, roles and permissions table, encryption, privacy and consent, compliance, data sovereignty (where data lives, who owns it, export and delete on request), responsible-AI controls, a table of at least 6 risks and how each is reduced, and an honest list of what a real launch still needs.
- /audit: a "Run audit" button that produces one report covering security, privacy, compliance, governance, responsible AI, data sovereignty, operational readiness and risk. Each area shows pass, partial or gap, the evidence checked in this app, and the next step. It must report real gaps honestly. Also show the total number of individual checks passed, and build the controls that can be built now instead of listing them as gaps. Add print/export, and a searchable log of actions below it.
- /docs: what the app is, a 3-minute guided test for reviewers with numbered steps and links, a guide for each role, a checklist of all routes, and the exact master prompt used, at /docs/prompt.
Do not invent statistics, partners, customers or awards. Label guesses as "Assumption".

13. ADMIN (/admin)
Overview numbers, users and roles, approvals, AI agents (purpose, on/off switch, last activity), prompt library (view and edit the prompt of each agent), AI decision log (input, output, confidence, who approved it), knowledge base manager, workflow automations, system settings, and activity log.

14. AI BEHAVIOUR
Show every AI result with a label "AI suggestion", a one-sentence reason, and Approve / Edit / Reject buttons. Save each decision to the AI decision log. Ask for approval only where a human decision matters; routine routing by the Coordinator is logged, not sent for approval. Use the live AI service built into this platform, called only from the server, for the Intake Agent, the Follow-up Agent and knowledge base answers. If it is slow or unavailable, switch to clear built-in rules so the demo never breaks, and label that result "Demo logic".

15. AGENTS, MEMORY, KNOWLEDGE AND AUTOMATION
- A Coordinator Agent receives each request and passes it to the specialist agents in section 5 (its sub-agents). Each agent has a written role, inputs, outputs, limits and a point where it must ask a human.
- Memory: remember each user's preferences and past records, only with consent, with "See what AI remembers" and "Delete my memory".
- Knowledge base: at least 8 short documents for this topic. Agents answer from them and show which document was used. If someone describes a symptom instead of asking a question, show a "Book a serial" button with their words already filled in, after the emergency check. If nothing matches, the agent says it does not know and offers the next useful step.
- Workflow automation: a page with at least 4 ready "When this happens, do this" rules for this product, each with an on/off switch, a working Test button and a run history.

16. QUALITY
- Store data in the real database. It must remain after a page refresh.
- Protect tables with access rules. Never put secret keys in the browser or the repository.
- Outside services such as SMS, payments and maps are simulated, with a visible "Sandbox" badge.
- Every button does something visible. No dead links, no "coming soon", no lorem ipsum.
- Only the current page is highlighted in the menu.
- Built to grow: reusable components, indexed tables, paged lists, and country, language and currency kept as settings.
- Add page titles, a favicon and a share image. The app must be ready to publish at a public URL.
- Save every file as UTF-8. Bangla text and the ৳ sign must display correctly in every screen, sample record, search tag and message. If any garbled characters appear, fix them.
- The knowledge base must answer questions asked in Bangla and Banglish as well as English.
- Show loading, empty and error states. Use readable contrast, labelled inputs and keyboard access.

17. FINAL CHECK
Open every route: /, /app, /demo-user, /demo-admin, /admin, /presentation, /pitchdeck, /architecture, /data, /security, /audit, /docs, /docs/prompt. Fix any blank page, error, dead button or garbled Bangla text. Test the main feature from start to finish once as each role. Then stop.