---
name: offer-platform
description: How Viktoria's job-search platform "Оффер" is built and the rules for changing it. Read before any work on the board, collectors, CVs or docs.
---

# Оффер: how the platform works

Talk to Viktoria in Ukrainian, plain words, short UI copy. Code, commits and file names in English.

## Parts (all in the cloud, her Mac is not needed)
- **Cloudflare Worker `offer`** (`backend/src/index.ts`), live at https://offer.thenose.workers.dev.
  - Cron `0 5 * * *` UTC (6:00 Warsaw): collect vacancies, score, save, morning digest.
  - Cron `0 17 * * SUN`: weekly summary.
  - Serves the cabinet (`backend/src/app.html`), login (`login.html`, secret `BOARD_PASSWORD`) and JSON API (`api.ts`, `/api/*` needs the session cookie).
- **D1 database `offer`**, id `4ae0244c-01ab-4652-af5d-a0093cbd4dce`. Tables: vacancies, applications, drafts (kinds cv_en, cv_pl, cover_letter, form_answers, interview_prep), networking, runs, settings (base_cv_en, base_cv_pl, form_answers, profile).
- **Collectors** `backend/src/sources/`: Djinni (RSS), NoFluff, Pracuj in the Worker; DOU, JustJoin and company career pages (`careers.ts`, list in `companies.ts`, source `careers`, shown as «сайт компанії») from GitHub Actions `collect.yml` → `scripts/collect-gh.ts`. Career pages: public ATS feeds (Greenhouse, Ashby, Lever, Workable, SmartRecruiters, Recruitee, Breezy, Teamtailor), the company's DOU page, or a plain careers page; only her role titles and places pass. New company: `node --experimental-strip-types scripts/discover-careers.ts <name>` from GitHub Actions (this container can't reach ATS hosts). A failure is logged in `runs`, never crashes the run. International remote boards (`remote.ts`: Remotive, Jobicy, Himalayas, We Work Remotely) also run from `collect-gh.ts`, same title filter as career pages, only jobs open to Europe/Poland/worldwide.
- **Scoring** `profile.ts` + `score.ts`: keywords + her stack (profile.stack, +5 per group, max 25), Tier A ≥75, Tier B ≥50; board sorts fresh first (≤3 days, ≤7, rest), hides >21 days; excludes by title sales, BDR/SDR, Account, VIP, support, HR, and **traffic buying** (`UA_TITLE`: User Acquisition, UA/UAM, media buyer, performance/paid marketing, Meta/Google Ads, affiliate, arbitrage; by text `UA_TEXT` or 3+ 'user acquisition' unless PMM/lifecycle/onboarding/retention/PM title; `rescore()` hides such 'new' rows; she never wants them, 16.12); by text B2B SaaS, Creative, cold calls; excludes Senior/Lead/Head titles (unless Middle) and 5+ years of experience (yearsRequired, EN/UA/PL); 4 years −5, up to 3 years +5, the requirement is shown on the card. Also hidden: iGaming CRM/retention/VIP roles (iGaming itself is fine: she is open to iGaming PMM/Growth), other markets or languages (title GEO / X-speaking / Italy, NL, DACH…; text native/fluent/C1 in a language other than EN/PL/UA). CRM/email-only titles −20. Every morning `rescore()` re-applies the rules to untouched ('new') rows and `fillCompanies()` reads Djinni company names from the job page og:title (15 per run). «Сьогодні» panel (`todayPanel()` in app.html; right column on wide screens, collapsible strip under 1280px): her goal is 10 applications/day, 50/week (bars «Подала сьогодні», «За тиждень» from applied_at); items each name a concrete thing with an «Відкрити» button: today's events, follow-ups whose next_at is due, «Подати» = 10 minus sent today (≤14 days, Tier A then B, one per company; 3 shown, rest under «Ще N»; ticking one = setStatus applied), LinkedIn only for a named person from Нетворкінг; × on a vacancy item skips it from the plan for good (settings plan_hidden.skip), other auto × hide for today; «Мої» = her own tasks (unfinished carry over with «з <date>»); «Далі» = next event/interview. No generic tasks.
- **CV tailoring**:
  - Rule-based `tailor.ts`: reorders base-CV lines by fit to the vacancy and drops CRO and A/B %. It runs on collect and from the «Підлаштувати під вакансію» button.
  - Every morning at 7:07 Warsaw, the project's scheduled task rewrites the CVs and letters with Claude (skill `offer-daily-cv`). No paid API key: she refused one.
- **Deploy**: GitHub Actions on push to main (skill `offer-deploy`).
- **Prototype** `design/Main.dc.html`; system doc `docs/SYSTEM.md` + https://claude.ai/artifact/WXhCGT91r7uCvjXdm41TV2.

## Rules
- After every system change update `docs/SYSTEM.md` in the same commit AND the Claude Doc above, in plain non-technical Ukrainian. Strengths/risks and next steps are plain lists, no charts.
- Design: white background, electric blue #2E2BE0 used sparingly, light sticker labels with a coloured left bar, Inter Tight. No pastel, orange, black fills, loud colours, condensed fonts, explanatory paragraphs in UI.
- Her profile: PMM / Growth, B2C (subscription, web2app, EdTech…), Warsaw (≤1h commute; her district is for the internal commute filter only, never in outward texts) or remote, UoP or zlecenie, from $2200 (outward answer exactly "From $2,200 per month.", no PLN, no conditions). Has her own agency (evenings), so flag companies that forbid side business.
- CV rule: true facts only, no CRO, no A/B percentages. Never put her phone or email in the repo.
- Never send anything on her behalf (applications, emails, LinkedIn). LinkedIn: no automation.
- Secrets only as Worker secrets or GitHub secrets, never in chat or git.
- Migrations: only via `wrangler d1 migrations apply` (CI or her Mac), never raw DDL through a connector.
- On her Mac the repo lives in `~/Projects/PupsikViksik`; nothing outside it changes without her OK (guard hook).
- Tests: `cd backend && npm test && npm run typecheck`.
- **Calendar**: `applications.next_at` (local Warsaw `YYYY-MM-DDTHH:MM`, set in the vacancy detail next to next_step). «Календар» has week navigation and shows events, interviews (recruiter/tech), follow-ups, her Google busy times (settings `gcal_busy`) and free windows (weekdays 10:00–13:00 minus busy). Sync with Google Calendar = scheduled task trig_01KFcL1ebwUyGjF6jDAVy3YU at 7:41/13:41/19:41 Warsaw following skill offer-calendar-sync (no OAuth in the Worker).
