---
name: offer-daily-cv
description: Daily job for the Оффер board - write a tailored CV (EN, PL), cover letter and application-form answers for each new vacancy in D1. Use for the 7:07 scheduled run or when she asks to (re)write CVs or letters for vacancies.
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
   - `cover_letter`: English, HER STRUCTURE (2026-12-16; replaces the old fixed template): 4 blocks, 3–5 sentences in total, personal and concrete, no stock phrases. Read the whole posting first.
     ```
     Hi <hiring manager's first name if named> | Hi <Company> team, | Hi there,

     <1. Hook: the first sentence hooks at once with something concrete: her number or an insight about THEIR product. Never "I'm excited to apply".>

     <2. Why Company: why exactly them. New for every company: what she noticed in their product, onboarding or market and why it's close to her.>

     <3. Why Me: 1–2 strongest proofs for THIS role, with numbers (e.g. activation 30% → 36% at Jenzi, 150 beta sign-ups in 12 hours).>

     Case studies: https://drive.google.com/file/d/1915Z0mTuEsjpSqOd80D_dmJcmNAQ-6W9/view?usp=sharing
     <4. Closing: one short, confident line inviting to talk, e.g. "Let's talk about the first funnel for the unit." Never "hope to hear from you".>

     Viktoria Kuderska
     ```
     - Style reference = her own final Applyft letter (16.12): short separate sentences, plain words, no colons chaining two facts.
       ```
       Hi Applyft team,

       Mental health apps lose people when the first session asks for effort before it gives any relief. In an AI English-learning app I raised activation from 30% to 36% by fixing an empty first session.

       For a new mental health product I'd test a short check-in quiz that ends with one calming exercise before the paywall, so the user feels the result before paying.

       This space is close to me: I worked on Stillplace, an ambient sound app for relaxation, focus and sleep. It taught me to validate demand before building, which is exactly how I'd approach a new unit.

       Case studies: https://drive.google.com/file/d/1915Z0mTuEsjpSqOd80D_dmJcmNAQ-6W9/view?usp=sharing
       Let's talk about the first funnel for the unit.

       Viktoria Kuderska
       ```
     - Stillplace wording (her words): "I worked on Stillplace, an ambient sound app for relaxation, focus and sleep." Use it for wellness, mental health, sleep, meditation roles.
     - Don't emphasise the agency or co-founding it; mention the partner channel only if the role is about partnerships.
     - No [hypothesis] block any more: an idea for their product belongs in Why Company.
     - One product per sentence: never glue results of different products together (e.g. Primeage + Jenzi D7). Each number says which product it came from.
     - Primeage (quiz funnel, Meta Ads) only when the posting itself is about quiz funnels or Meta-tested funnels; otherwise leave it out (letters and form answers).
     - Don't name the company's internal products she may not know (e.g. "Geozilla" for Applyft); say it in plain words ("your family safety apps").
     - Blocks 1, 3 and 4 may reuse wording between companies; block 2 is always new.
     - Never name her district in any text (CV, letter, answers): just "Warsaw".
     - Salary, if ever asked: exactly "From $2,200 per month." No PLN conversion, no contract conditions.
     - If the agency comes up: "at a marketing agency" (never "my agency").
   - **Hard rules**:
     - Only true facts from her CV. Never invent employers, dates, numbers, tools or results.
     - No CRO, no conversion-rate optimisation and no A/B-test percentages.
     - No phone, email or contacts.
   - `form_answers`: answers to real application-form questions, tailored to this company. Format, one block per question, blocks separated by a blank line:
     ```
     Q: What are your general expectations from the role and the company?
     A: <answer>
     ```
     Questions, in this order: general expectations from the role and the company; what products you have worked with and your specific role; why do you want to join <Company>; your biggest professional achievement; one question about the posting's main focus (e.g. "How would you improve our onboarding?" / "Tell us about your experience with retention"); then 2–3 questions about this posting's own requirements where her fit is not obvious from the CV (her «gaps»: e.g. "Describe your performance marketing experience", "Have you owned a paywall or pricing tests?", "Experience with ASO / UA?"), each answered the way she answers (2026-12-16): what she actually did, with numbers, then one honest line on the limit ("My strength is linking creative testing to funnel metrics, not large-scale media buying."). Different for every company: read the whole posting first. Salary, start date, location and languages are added by the board, don't write them.
     - Short: 2–3 sentences each (products: 3–4 bullets). Plain, no over-explaining, no "great question", no filler about passion.
     - Name the company and its product and one concrete thing from the posting where it is true for her.
     - Key numbers to use (true, from her CV and case deck): activation 30% → 36% and D7 retention 12% → 15% at Jenzi (AI English-learning app, Junior PMM); AboutMatcha (new FMCG brand, Head of Marketing): #3 in category on Google Maps in 3 months, $200K/month, 1 → 5 locations; pre-launch mobile game Around Warsaw: 150 beta sign-ups from ~270 visitors (55%), $0 ad spend; at a marketing agency: partner channel 70% of revenue, 16 of 20 leads, average deal $500 → $3K+; AI project manager built on Claude: overdue tasks 5 → 2 a week.
     - Fixed answers: salary "From $2,200 per month."; start "Immediately."; location "Based in Warsaw. Open to hybrid in Warsaw or fully remote."; languages "Ukrainian: native. English: B2+. Polish: B2+." 2–3 year goal: Senior PMM (not Head).
     - The board builds its own rule-based answers (`backend/src/answers.ts`) when there is no draft; yours replace them.
4. **Save** with parameterised queries (params array):
   - `cv_en`, `cv_pl`: `INSERT INTO drafts (vacancy_id, kind, body) VALUES (?1, ?2, ?3) ON CONFLICT(vacancy_id, kind) DO UPDATE SET body = excluded.body, created_at = datetime('now')`
   - `cover_letter`: `INSERT OR IGNORE INTO drafts (vacancy_id, kind, body) VALUES (?1, 'cover_letter', ?2)`. Never overwrite a letter she may have edited. Exception: a letter still in the OLD template (body contains "I'm applying for the" and "Over the last 4 years I've launched brands") may be rewritten in the new structure with an UPDATE.
   - `form_answers`: `INSERT OR IGNORE INTO drafts (vacancy_id, kind, body) VALUES (?1, 'form_answers', ?2)` (never overwrite: she may have edited or pasted her own questions).
5. **Rewrite board answers after reading the posting.** On the board she pastes a form's questions; the board answers instantly from rules (`backend/src/answers.ts`) and saves them as `A(auto): …`, or `A: ` empty when it had nothing true to say. Its rules only know the company name and 1–2 topics, so read the whole vacancy (`description`, and the job page if the description is short) and rewrite every `A(auto):` and empty `A:` answer for this exact role, for any vacancy that is not hidden:
   ```sql
   SELECT d.vacancy_id, d.body, v.title, v.company, v.url, v.description FROM drafts d JOIN vacancies v ON v.id = d.vacancy_id
   WHERE d.kind = 'form_answers' AND v.status != 'hidden'
     AND (d.body LIKE '%A(auto):%' OR d.body LIKE '%' || char(10) || 'A: ' || char(10) || '%' OR d.body LIKE '%' || char(10) || 'A: ')
   ```
   Write each as `A: <answer>` (drop `(auto)`), same rules as above; never change a plain `A:` line that already has text (she wrote or edited it) or the order of questions. Save with `UPDATE drafts SET body = ?1 WHERE vacancy_id = ?2 AND kind = 'form_answers'`. If a true answer needs a fact you don't have (work permit, notice at a current job, how she heard about them), write `A: [заповни сама]`.
   - Performance marketing / paid ads (her words, 2026-12-16): hands-on Meta Ads (Facebook, Instagram) plus influencer marketing; AboutMatcha $10K paid + $20K influencer budget, ROMI by channel, spend moved to best creatives and audiences; on the same launch CRO on the ordering funnel lifted order conversion by 30% (she allows this one in form answers); Primeage quiz funnel tested with Meta Ads; game validated with organic Reels: 150 beta sign-ups in 12 hours, 55% landing conversion; strength = creative testing linked to funnel metrics, not large-scale media buying.
6. **Report** in Ukrainian, in two lines: how many vacancies were done and how many are still waiting.

## Skip these (2026-12-09)
- iGaming CRM/retention/VIP roles (iGaming PMM/Growth is fine, she is open to it), and roles for another market or language (GEO, X-speaking, native/fluent Italian, Dutch, German, Spanish...). She is PMM/Growth with EN, PL, UA. If one is still 'new', set status='hidden' instead of writing a CV.
- Djinni rows often have company NULL: if you open the job page, write the company from its title ("Role at Company") into vacancies.company.
