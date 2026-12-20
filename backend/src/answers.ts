// Answers to real application-form questions, built from her true facts only (no paid AI).
// The function is self-contained on purpose: index.ts injects formAnswer.toString() into the cabinet,
// so the board answers pasted questions in the browser. Anything it can't match returns '' and the
// scheduled Claude task fills it in (skill offer-daily-cv, step «form answers»).

export interface AnswerCtx {
  company?: string | null;
  role?: string | null;
  focus?: string | null; // e.g. "onboarding and retention", from the posting
  hypothesis?: string | null; // her product hypothesis for this vacancy
}

export function formAnswer(question: string, ctx: AnswerCtx): string {
  const q = ` ${question.toLowerCase().replace(/\s+/g, ' ')} `;
  const co = (ctx.company || '').trim();
  const company = co || 'the company';
  const product = co || 'your product';
  const focus = ctx.focus || 'growing the product funnel';
  const hyp = (ctx.hypothesis || '').replace(/^looking at [^,]+, my first hypothesis:\s*/i, '').trim()
    || 'end the first session with a quick win, before asking the user for anything.';
  const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  const LOC = 'Based in Warsaw. Open to hybrid in Warsaw or fully remote.';
  const ACTIVATION = 'At Jenzi, an AI English-learning app, new users stalled on an empty first session. I found it in the Amplitude funnel and store reviews, briefed one-tap import of their own content plus first-session tutorials, and activation grew from 30% to 36% (cohorts before vs after).';
  const RETENTION = 'At Jenzi I compared retained and churned cohorts and briefed spaced-repetition reminders and 3 new exercise formats. D7 retention grew from 12% to 15%.';
  const LAUNCH = 'I launched AboutMatcha, a new FMCG brand, from a venue under construction: research-based positioning, GTM and launch. #3 in its category on Google Maps in 3 months, $200K/month revenue, then 1 → 5 locations with the playbook I built.';
  const PARTNERS = 'At a marketing agency I built a partner channel with zero paid acquisition: customer interviews, a referral offer and 3 strategic partners. It now brings 70% of revenue and 16 of 20 leads, and the average deal grew from $500 to $3K+.';
  const FUNNELS = 'I built a one-action landing for a pre-launch mobile game: 150 beta sign-ups from ~270 visitors (55%) with $0 ad spend. I also built quiz-style onboarding for Stillplace (ambient sound app) and Primeage (fitness app for 55+, tested with Meta traffic).';

  const rules: [RegExp, () => string][] = [
    [/salary|compensation|expected (pay|rate|gross|net)|rate expectation|pay expectation|wynagrodz|зарплат|financial expectation/, () => 'From $2,200 per month.'],
    [/notice period|when (can|could) you (start|join)|start date|earliest (start|date)|availability to start|available to start|how soon/, () => 'Immediately.'],
    [/relocat|where are you (based|located)|current location|your location|based in|on-?site|hybrid|office|commut|work remotely|remote work/, () => LOC],
    [/language|english|polish|ukrainian|język/, () => 'Ukrainian: native. English: B2+. Polish: B2+.'],
    [/products? (have )?you('ve| have)? (worked|launched|built)|(worked|work) (on|with) .*products?|which products|what products|your (specific |exact )?role (in|on|was)|what was your (specific )?role/, () => [
      '• Jenzi, AI English-learning app (Junior PMM): onboarding, activation and retention. Activation 30% → 36%, D7 retention 12% → 15%.',
      '• AboutMatcha, new FMCG brand (Head of Marketing): GTM and launch, #3 in category in 3 months, $200K/month, 1 → 5 locations.',
      '• Around Warsaw, pre-launch mobile game: positioning and pre-launch marketing, 150 beta sign-ups from ~270 visitors (55%), $0 ad spend.',
      '• Marketing agency (Head of Marketing & Growth): partner channel that brings 70% of revenue; average deal $500 → $3K+.',
    ].join('\n')],
    [/expect|looking for in (a|the|your next)|ideal (role|company|job|team)|what do you want from|important to you in/, () =>
      `From the role: owning a clear part of the funnel (${focus}), with access to product data and room to test and measure. From ${company}: a B2C product with real users, a team that ships fast, and room to grow into a Senior PMM.`],
    [new RegExp(`why (do you want to |would you like to |are you interested in |did you choose )?(join|work (at|for|with)|apply|us\\b|our\\b|this company)|interest(ed)? in (us|our|this company|the company|joining)|motivat|what attracts|why .*company${co ? `|${co.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}` : ''}`), () =>
      `${cap(focus)} is exactly where I've had results: I raised activation in an AI English-learning app from 30% to 36% by fixing an empty first session. I want to bring that to ${product} and work where I see the whole funnel, not just the first click.`],
    [/why (product|pmm|product marketing|growth|this role|this position|marketing)|career (change|goal|switch|plan)|leav|transition|switch|move (from|into)|next (2|3|two|three|few) years|where do you see/, () =>
      "I'm moving from agency work into product because I want to see the whole funnel, not just the first click. My strongest results already come from product work: activation 30% → 36% and D7 retention 12% → 15% in an AI EdTech app. In 2–3 years I see myself as a Senior PMM."],
    [/performance|paid (media|ads|marketing|acquisition|social)|meta ads|facebook|instagram ads|media buy|ad budget|ads? (experience|campaign)|romi|roas|influencer/, () =>
      'My performance marketing is hands-on Meta Ads (Facebook, Instagram) plus influencer marketing. At AboutMatcha, a new FMCG brand in Warsaw, I managed a $10K paid and a $20K influencer budget, tracked ROMI by channel and moved spend to the best creatives and audiences. I also tested a quiz funnel for a fitness app for seniors (Primeage) with Meta Ads, and validated a pre-launch mobile game with organic Reels: 150 beta sign-ups in 12 hours, 55% landing conversion. My strength is linking creative testing to funnel metrics, not large-scale media buying.'],
    [/paywall|subscription|monetiz|pricing|trial/, () => `Closest: at Jenzi I worked on the steps before payment, activation 30% → 36% and D7 retention 12% → 15%. For ${product} I'd start here: ${hyp}`],
    [/retention|churn|engagement|re-?engag|lifecycle/, () => RETENTION],
    [/onboarding|activation|first session|aha/, () => ACTIVATION],
    [/funnel|web2app|web-to-app|quiz|landing|conversion/, () => FUNNELS],
    [/how would you|improve|ideas? for|hypothes|first (30|60|90)|what would you (do|change)/, () => hyp],
    [/launch|go-to-market|\bgtm\b|position/, () => LAUNCH],
    [/partner|channel|acquisition|referral|lead gen/, () => PARTNERS],
    [/achiev|proud|success|biggest (win|result|impact)|accomplish|impact you|result you/, () => ACTIVATION],
    [/\bai\b|chatgpt|claude|llm|automat/, () => 'I use Claude every day. I built an AI project manager on Claude for a team of 10: overdue tasks went from 5 to 2 a week. I also built a quiz onboarding flow for Stillplace with AI tools.'],
    [/tool|amplitude|mixpanel|analytic|ga4|posthog|firebase|data|metric|cohort/, () => 'Amplitude, PostHog, Firebase Analytics, GA4 and Meta Ads Manager. I use them for funnel and cohort analysis, e.g. finding where new users stall in onboarding.'],
    [/years|relevant experience|your experience|background|experience (in|with)/, () => '4 years in marketing and growth: product marketing in an AI EdTech app, launching a new FMCG brand, and growth at a marketing agency.'],
    [/about yourself|introduce yourself|tell us about you|describe yourself|summary|cover letter|motivation letter|anything else/, () =>
      "I'm a product marketer with 4 years in marketing and growth for EdTech apps and consumer brands. I raised activation in an AI English-learning app from 30% to 36% and D7 retention from 12% to 15%, and launched a new FMCG brand to $200K/month. Now I'm looking for a PMM or Growth role in a B2C product."],
    [/portfolio|case stud|work samples|examples of your work/, () => 'Case studies: https://drive.google.com/file/d/1915Z0mTuEsjpSqOd80D_dmJcmNAQ-6W9/view?usp=sharing'],
    [/cross-functional|stakeholder|collaborat|team/, () => 'At Jenzi I wrote growth hypotheses and briefs for product and design and measured the results with them. At a marketing agency I built and led a team of 10 across design, analytics and marketing.'],
  ];
  for (const [re, answer] of rules) if (re.test(q)) return answer();
  return '';
}
