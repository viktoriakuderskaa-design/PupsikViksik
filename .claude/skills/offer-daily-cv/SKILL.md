---
name: offer-daily-cv
description: Daily job for the Оффер board - write a tailored CV (EN, PL) and cover letter for each new vacancy in D1. Use for the 7:07 scheduled run or when she asks to (re)write CVs or letters for vacancies.
---

# Daily CVs and letters for new vacancies

Works fully in the cloud through the Cloudflare D1 query tool (database `4ae0244c-01ab-4652-af5d-a0093cbd4dce`). Do not change schema, do not touch `d1_migrations`, do not send anything to anyone.

1. **Base material**: `SELECT key, value FROM settings WHERE key IN ('base_cv_en','base_cv_pl','profile','form_answers')`.
   - Numbers: always the «Key numbers» list below.
   - If the base CVs are empty, read her doc «CV і LinkedIn: Product Marketing Manager» (https://claude.ai/artifact/RJqP3qyfy8D47dM68vWdaM).
   - With no CV source at all, stop and say so.
2. **Pick vacancies** (max 15 a run; fresh ones first: posted in the last 3 days, then Tier A, then score; skip anything older than 21 days; `cover_letter` missing = not done yet):
   ```sql
   SELECT id, title, company, location, description, tier, reasons, published_at FROM vacancies v
   WHERE status = 'new' AND (published_at IS NULL OR published_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-21 days'))
     AND NOT EXISTS (SELECT 1 FROM drafts d WHERE d.vacancy_id = v.id AND d.kind = 'cover_letter')
   ORDER BY (published_at >= strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days')) DESC, (tier = 'A') DESC, score DESC LIMIT 15
   ```
   If she names a vacancy, do that one instead.
3. **Write** for each:
   - `cv_en`: plain text, the same sections as her base CV.
     - Put the bullets and skills that match the vacancy first.
     - Use the vacancy's wording only where it is true for her.
     - Keep it to one page.
   - `cv_pl`: the same CV in natural Polish.
   - `cover_letter`: English, her final template (2026-12-09), word for word, no placeholders left:
     ```
     Hi <first name>, | Hi <Company> team, | Hi there,

     I'm applying for the <role> role. Over the last 4 years I've launched brands and worked on app funnels. Most recently, I raised activation in an AI English-learning app from 30% to 36% by fixing an empty first session, and at a marketing agency I built a partner channel that now brings 70% of revenue.

     Your focus on <1-2 areas from the posting: onboarding / retention / paywall / activation …> is exactly where I've had results, and I'd be glad to share how I'd approach it in <product name>.

     I'm moving from agency work into product because I want to see the whole funnel, not just the first click. Here are my case studies: https://claude.ai/artifact/UnFJ5b9XmehRoTdD6xc6Ss. Happy to talk through any of them.

     Viktoria
     ```
     - Tier A: also append at the very end (the board inserts it after the first paragraph):
       ```
       [hypothesis]
       Looking at <product>, my first hypothesis: <one concrete idea for onboarding / paywall / activation / retention>
       [/hypothesis]
       ```
     - Never name her district in any text (CV, letter, answers): just "Warsaw".
     - Salary, if ever asked: exactly "From $2,200 per month." No PLN conversion, no contract conditions.
     - Keep her wording exactly: "at a marketing agency" (never "my agency") and the "moving from agency work" sentence are hers.
   - **Hard rules**:
     - Only true facts from her CV. Never invent employers, dates, numbers, tools or results.
     - No CRO, no conversion-rate optimisation and no A/B-test percentages.
     - No phone, email or contacts.
4. **Save** with parameterised queries (params array):
   - `cv_en`, `cv_pl`: `INSERT INTO drafts (vacancy_id, kind, body) VALUES (?1, ?2, ?3) ON CONFLICT(vacancy_id, kind) DO UPDATE SET body = excluded.body, created_at = datetime('now')`
   - `cover_letter`: `INSERT OR IGNORE INTO drafts (vacancy_id, kind, body) VALUES (?1, 'cover_letter', ?2)`. Never overwrite a letter she may have edited.
5. **Report** in Ukrainian, in two lines: how many vacancies were done and how many are still waiting.

## Key numbers (2026-12-16, must match everywhere)
Same list as `KEY_NUMBERS` in `backend/src/app.html` («Матеріали» on the board). They win over any other version, including her CV doc: change both places together.
- Activation 30% → 36% (+6 pp / +20%), Jenzi.
- D7 retention 12% → 15% (+3 pp / +25%), Jenzi.
- Around Warsaw game: 150 beta sign-ups from ~270 visitors (55%). Not "~50%".
- Partner channel: 70% of agency revenue, 16 of 20 leads.
- Average contract $500 → $3K+/month.
- AboutMatcha: #3 in category within 3 months, $200K/month, 1 → 5 locations, order conversion 3% → 4% (a plain result; never call it CRO, never an A/B percentage).
- AI project manager: overdue tasks 5 → 2 a week.
- Salary: "From $2,200 per month."
Use only the ones that fit the vacancy; never round or change them.

## Skip these (2026-12-09)
- iGaming CRM/retention/VIP roles (iGaming PMM/Growth is fine, she is open to it), and roles for another market or language (GEO, X-speaking, native/fluent Italian, Dutch, German, Spanish...). She is PMM/Growth with EN, PL, UA. If one is still 'new', set status='hidden' instead of writing a CV.
- Djinni rows often have company NULL: if you open the job page, write the company from its title ("Role at Company") into vacancies.company.
