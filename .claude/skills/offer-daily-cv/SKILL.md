---
name: offer-daily-cv
description: Daily job for the Оффер board - write a tailored CV (EN, PL) and cover letter for each new vacancy in D1. Use for the 7:07 scheduled run or when she asks to (re)write CVs or letters for vacancies.
---

# Daily CVs and letters for new vacancies

Works fully in the cloud through the Cloudflare D1 query tool (database `4ae0244c-01ab-4652-af5d-a0093cbd4dce`). Do not change schema, do not touch `d1_migrations`, do not send anything to anyone.

1. **Base material**: `SELECT key, value FROM settings WHERE key IN ('base_cv_en','base_cv_pl','profile','form_answers')`.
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
   - `cover_letter`: English, at most 170 words, her agreed template:
     ```
     Hi <Company> team,   (or "Hi <first name>," if the hiring manager is named; "Hi there," if the company is unknown)

     I'm a product marketing manager with 4 years of launching brands and working on app funnels. In an AI EdTech app I raised activation from 30% to 36%, and I built a partner channel that brings 70% of revenue.

     <Tier B only: one paragraph with the CV fact closest to this vacancy>

     <one or two sentences on why their product is personally close to her, from the vacancy text and her real interests (EdTech, wellness, games, Warsaw)>

     Case studies: https://claude.ai/artifact/UnFJ5b9XmehRoTdD6xc6Ss
     Happy to talk.
     Viktoria
     ```
     - Tier A: instead of the Tier B paragraph, append at the very end this block. The board inserts it after the first paragraph when she copies the letter:
       ```
       [hypothesis]
       Looking at <product>, my first hypothesis: <one concrete idea for onboarding / paywall / activation / retention>
       [/hypothesis]
       ```
     - Never mention her agency anywhere, and no "moving from agency work" or other career-change lines.
     - Never leave a placeholder: every paragraph is real text. If there is nothing true and personal to say about the product, leave that line out.
   - **Hard rules**:
     - Only true facts from her CV. Never invent employers, dates, numbers, tools or results.
     - No CRO, no conversion-rate optimisation and no A/B-test percentages.
     - No phone, email or contacts.
4. **Save** with parameterised queries (params array):
   - `cv_en`, `cv_pl`: `INSERT INTO drafts (vacancy_id, kind, body) VALUES (?1, ?2, ?3) ON CONFLICT(vacancy_id, kind) DO UPDATE SET body = excluded.body, created_at = datetime('now')`
   - `cover_letter`: `INSERT OR IGNORE INTO drafts (vacancy_id, kind, body) VALUES (?1, 'cover_letter', ?2)`. Never overwrite a letter she may have edited.
5. **Report** in Ukrainian, in two lines: how many vacancies were done and how many are still waiting.
