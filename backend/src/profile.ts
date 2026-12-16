// Mirrors PROJECT.md. Edit here when the profile changes.
const OTHER_LANGS = 'italian|dutch|german|deutsch|french|spanish|portuguese|turkish|czech|slovak|romanian|hungarian|greek|swedish|norwegian|danish|finnish|hebrew|arabic|japanese|korean|chinese|hindi|італійськ\\p{L}*|іспанськ\\p{L}*|німецьк\\p{L}*|французьк\\p{L}*|португальськ\\p{L}*|турецьк\\p{L}*|нідерландськ\\p{L}*|чеськ\\p{L}*|włosk\\p{L}*|niemieck\\p{L}*|francusk\\p{L}*|hiszpańsk\\p{L}*';

// Titles of traffic-buying jobs: User Acquisition, UAM, media buyer, paid/performance ads, affiliates, arbitrage.
export const UA_TITLE = /user acquisition|\bua\b|\buam\b|\bua[ -]?(manager|specialist|buyer|lead)|media ?buy|traffic (manager|buyer)|\bpaid\b|\bperformance (marketing|media|social|ads|acquisition|traffic|growth)|\bppc\b|\basa\b|apple search ads|\bsem\b|google ads|meta ads|facebook ads|tiktok ads|affiliat|арбітраж|арбитраж|баєр|байер|закуп\p{L}* трафік|медіабаєр|медиабайер|pozyskani\p{L}* użytkownik/iu;
// Description of a traffic-buying job hiding behind a "Growth" title.
export const UA_TEXT = /media ?buy|offerwall|закуп\p{L}* трафік|арбітраж трафік|traffic arbitrage/iu;

export const profile = {
  roles: [
    'product marketing', 'pmm', 'growth marketing', 'growth manager', 'monetization',
    'onboarding', 'activation', 'retention', 'lifecycle', 'crm marketing', 'go-to-market',
    'product growth', 'marketing growth', 'engagement manager', 'conversion manager', 'web2app', 'funnel',
    // Polish titles (Pracuj, JustJoin, NoFluff)
    'marketingu produktowego', 'marketing produktowy', 'product marketing specialist', 'specjalista ds. marketingu', 'specjalistka ds. marketingu', 'growth', 'retencj', 'monetyzacj',
  ],
  // Plain marketing titles (we search Pracuj for "marketing manager" in Warsaw): a weaker match than PMM/Growth.
  generalRoles: ['marketing manager', 'marketing specialist', 'digital marketing', 'brand manager', 'menedżer marketingu', 'manager ds. marketingu', 'маркетолог', 'маркетинг-менеджер', 'marketing executive'],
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
    { re: /\bcreative (strategist|producer|designer|lead)\b|\bcopywriter\b|\bscriptwriter\b|\bvideo (creator|editor)\b|\bgraphic designer\b/i, why: 'Creative' },
    { re: /cold call|telemarketing|zimne telefony/i, why: 'холодні дзвінки' },
    { re: /\b(sales|account) (executive|manager)\b/i, why: 'продажі' },
    // She speaks EN, PL, UA (and RU): any other required language is out.
    { re: new RegExp(`(native|fluent|fluency|proficien\\w*|c1|c2|b2\\+?|speaking)[^.;\\n]{0,20}(?<!\\p{L})(${OTHER_LANGS})(?!\\p{L})|(?<!\\p{L})(${OTHER_LANGS})(?!\\p{L})[^.;\\n]{0,15}(native|fluent|c1|c2|b2|speaking|required|must)`, 'iu'), why: 'потрібна інша мова' },
  ],
  // Checked against the title only: these are sales or calling jobs, whatever the description says.
  excludeTitle: [
    { re: /\bsales\b|telesales|sprzeda|handlow|продаж|business development|\b(bdr|sdr)\b|account (executive|manager)|key account|lead gen/i, why: 'продажі' },
    { re: /\bgeo\b|-speaking|\b(italy|italian|nl|netherlands|dutch|germany|german|dach|france|french|spain|spanish|latam|brazil|portugal|turkey|turkish|czech|nordic|uk|taiwan|asia|apac|india|japan|korea|china|mena|africa|usa?|us market|canada|australia)\b/i, why: 'інший ринок або мова' },
    // User acquisition / media buying is buying ad traffic: not her job (16.12, she was clear).
    { re: UA_TITLE, why: 'закупівля трафіку (UA / media buying)' },
    { re: /\bvip\b|customer (support|success)|call cent|\bhr\b|recruit/i, why: 'не маркетинг (VIP, підтримка, HR)' },
    { re: /^(?!.*product marketing).*(\banalyst\b|аналітик)/i, why: 'аналітик, не маркетинг' },
    { re: /^(?!.*\b(middle|mid)\b).*\b(senior|sr|lead|head|chief|director|principal|vp|starszy|starsza|kierownik|dyrektor)\b/i, why: 'рівень Senior / Lead' },
  ],
  // Companies she rejected (13.12): Ukraine-only products, Favbet, and ones she removed from the list.
  excludeCompany: /megogo|novapay|parimatch tech|favbet|nord ?security|macpaw/i,
  agencyAgainst: /no side (projects|business)|exclusive(ly)? (employment|commitment)|zakaz dzia[łl]alno[śs]ci konkurencyjnej/i,
};
