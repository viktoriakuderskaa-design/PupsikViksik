// Mirrors PROJECT.md. Edit here when the profile changes.
export const profile = {
  roles: [
    'product marketing', 'pmm', 'growth marketing', 'growth manager', 'monetization',
    'onboarding', 'retention', 'lifecycle', 'crm marketing', 'user acquisition',
  ],
  niches: [
    'subscription', 'web2app', 'mobile app', 'b2c', 'edtech', 'education', 'wellness',
    'health', 'fitness', 'meditation', 'igaming', 'gamedev', 'games', 'gaming',
  ],
  levels: { good: ['junior', 'middle', 'mid', 'regular', 'specialist'], bad: ['head of', 'director', 'vp ', 'lead', 'principal', 'senior'] },
  locations: ['warsaw', 'warszawa', 'remote', 'europe', 'ukraine', 'barcelona'],
  languages: ['english', 'polish', 'ukrainian'],
  exclude: [
    { re: /\bb2b\b.*\bsaas\b|\bsaas\b.*\bb2b\b/i, why: 'B2B SaaS' },
    { re: /\bcreative (strategist|producer|designer|lead)\b|\bcopywriter\b/i, why: 'Creative' },
    { re: /cold call|telemarketing|zimne telefony/i, why: 'холодні дзвінки' },
    { re: /\b(sales|account) (executive|manager)\b/i, why: 'продажі' },
  ],
  agencyAgainst: /no side (projects|business)|exclusive(ly)? (employment|commitment)|zakaz dzia[łl]alno[śs]ci konkurencyjnej/i,
};
