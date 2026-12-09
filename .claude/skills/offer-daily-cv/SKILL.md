---
name: offer-daily-cv
description: Daily job for the Оффер board - write a tailored CV (EN, PL) and cover letter for each new vacancy in D1. Use for the 7:07 scheduled run or when she asks to (re)write CVs or letters for vacancies.
---

# Daily CVs and letters for new vacancies

Works fully in the cloud through the Cloudflare D1 query tool (database `4ae0244c-01ab-4652-af5d-a0093cbd4dce`). Do not change schema, do not touch `d1_migrations`, do not send anything to anyone.

1. **Base material**: `SELECT key, value FROM settings WHERE key IN ('base_cv_en','base_cv_pl','profile','form_answers')`.
   - If the base CVs are empty, read her doc «CV і LinkedIn: Product Marketing Manager» (https://claude.ai/artifact/RJqP3qyfy8D47dM68vWdaM).
   - With no CV source at all, stop and say so.
2. **Pick vacancies** (max 15 a run, Tier A first; `cover_letter` missing = not done yet):
   ```sql
   SELECT id, title, company, location, description, tier, reasons FROM vacancies v
   WHERE status = 'new' AND NOT EXISTS (SELECT 1 FROM drafts d WHERE d.vacancy_id = v.id AND d.kind = 'cover_letter')
   ORDER BY (tier = 'A') DESC, score DESC, collected_at DESC LIMIT 15
   ```
   If she names a vacancy, do that one instead.
3. **Write** for each:
   - `cv_en`: plain text, the same sections as her base CV.
     - Put the bullets and skills that match the vacancy first.
     - Use the vacancy's wording only where it is true for her.
     - Keep it to one page.
   - `cv_pl`: the same CV in natural Polish.
   - `cover_letter` (English, ≤170 words):
     - Open with "Hi <Company> team,".
     - Who she is (product & growth marketer, ~4 years in EdTech, FMCG and agency), with one strongest relevant result.
     - Why this company and product.
     - What she brings in the first months.
     - Close with "Available to start right away. Best, Viktoria".
     - Tier A: after the first paragraph, add this block:
       ```
       [hypothesis]
       My hypothesis for your <product area>: <one concrete idea for onboarding / paywall / retention>
       [/hypothesis]
       ```
   - **Hard rules**:
     - Only true facts from her CV. Never invent employers, dates, numbers, tools or results.
     - No CRO, no conversion-rate optimisation and no A/B-test percentages.
     - No phone, email or contacts.
4. **Save** with parameterised queries (params array):
   - `cv_en`, `cv_pl`: `INSERT INTO drafts (vacancy_id, kind, body) VALUES (?1, ?2, ?3) ON CONFLICT(vacancy_id, kind) DO UPDATE SET body = excluded.body, created_at = datetime('now')`
   - `cover_letter`: `INSERT OR IGNORE INTO drafts (vacancy_id, kind, body) VALUES (?1, 'cover_letter', ?2)`. Never overwrite a letter she may have edited.
5. **Report** in Ukrainian, in two lines: how many vacancies were done and how many are still waiting.
