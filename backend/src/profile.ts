// Mirrors PROJECT.md. Edit here when the profile changes.
export const profile = {
  roles: [
    'product marketing', 'pmm', 'growth marketing', 'growth manager', 'monetization',
    'onboarding', 'retention', 'lifecycle', 'crm marketing', 'user acquisition',
    // Polish titles (Pracuj, JustJoin, NoFluff)
    'marketingu produktowego', 'marketing produktowy', 'product marketing specialist', 'specjalista ds. marketingu', 'specjalistka ds. marketingu', 'growth', 'retencj', 'monetyzacj',
  ],
  niches: [
    'subscription', 'web2app', 'mobile app', 'b2c', 'edtech', 'education', 'wellness',
    'health', 'fitness', 'meditation', 'igaming', 'gamedev', 'games', 'gaming',
  ],
  levels: { good: ['junior', 'middle', 'mid', 'regular', 'specialist'], bad: ['head of', 'director', 'dyrektor', 'kierownik', 'vp ', 'lead', 'principal', 'senior', 'starszy', 'starsza'] },
  locations: ['warsaw', 'warszawa', 'remote', 'zdaln', 'hybryd', 'europe', 'ukraine', 'barcelona'],
  languages: ['english', 'polish', 'ukrainian'],
  // Her stack: each group that the vacancy mentions adds points (one hit per group).
  stack: [
    { name: 'amplitude', words: ['amplitude', 'mixpanel', 'posthog'] },
    { name: 'когорти', words: ['cohort', 'когорт', 'kohort'] },
    { name: 'онбординг і квізи', words: ['onboarding', 'онбординг', 'quiz', 'квіз'] },
    { name: 'web2app', words: ['web2app', 'web-to-app', 'web to app', 'web funnel'] },
    { name: 'пейвол', words: ['paywall', 'пейвол', 'пейвoл'] },
    { name: 'підписки', words: ['subscription', 'підписк', 'subskrypc'] },
    { name: 'GTM і позиціонування', words: ['go-to-market', 'gtm', 'positioning', 'позиціонув', 'pozycjonow'] },
    { name: 'дослідження', words: ['user research', 'customer research', 'custdev', 'jtbd', 'interviews', 'інтерв'] },
    { name: 'AI-інструменти', words: ['ai tools', 'chatgpt', 'claude', 'llm', 'genai', 'ai-powered'] },
  ],
  exclude: [
    { re: /\bb2b\b.*\bsaas\b|\bsaas\b.*\bb2b\b/i, why: 'B2B SaaS' },
    { re: /\bcreative (strategist|producer|designer|lead)\b|\bcopywriter\b/i, why: 'Creative' },
    { re: /cold call|telemarketing|zimne telefony/i, why: 'холодні дзвінки' },
    { re: /\b(sales|account) (executive|manager)\b/i, why: 'продажі' },
  ],
  // Checked against the title only: these are sales or calling jobs, whatever the description says.
  excludeTitle: [
    { re: /\bsales\b|telesales|sprzeda|handlow|продаж|business development|\b(bdr|sdr)\b|account (executive|manager)|key account|lead gen/i, why: 'продажі' },
    { re: /\bvip\b|customer support|call cent|\bhr\b|recruit/i, why: 'не маркетинг (VIP, підтримка, HR)' },
    { re: /^(?!.*\b(middle|mid)\b).*\b(senior|lead|head|chief|director|principal|vp|starszy|starsza|kierownik|dyrektor)\b/i, why: 'рівень Senior / Lead' },
  ],
  agencyAgainst: /no side (projects|business)|exclusive(ly)? (employment|commitment)|zakaz dzia[łl]alno[śs]ci konkurencyjnej/i,
};
