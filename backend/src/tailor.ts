// Rule-based CV tailoring: reorders what is already in her base CV to fit a vacancy.
// It never adds facts: only lines from the base CV survive, in a new order.
// PMM rule (PROJECT.md): no CRO, no A/B-test percentages.

// Domain terms worth more than plain word overlap. Lowercase; EN + PL.
const TERMS: string[] = [
  'product marketing', 'go-to-market', 'gtm', 'positioning', 'messaging', 'launch', 'pricing', 'paywall',
  'monetization', 'subscription', 'web2app', 'onboarding', 'retention', 'lifecycle', 'crm', 'email', 'push',
  'growth', 'acquisition', 'user acquisition', 'paid', 'performance', 'meta ads', 'google ads', 'tiktok',
  'aso', 'app store', 'seo', 'content', 'ugc', 'influencer', 'partnership', 'partner', 'affiliate', 'community',
  'brand', 'social media', 'smm', 'research', 'user research', 'customer research', 'jtbd', 'interview', 'survey',
  'competitor', 'market research', 'analytics', 'amplitude', 'mixpanel', 'google analytics', 'ga4', 'looker',
  'sql', 'excel', 'dashboard', 'kpi', 'ltv', 'cac', 'roi', 'funnel', 'experiment', 'hypothes', 'mobile app',
  'app', 'b2c', 'edtech', 'education', 'fmcg', 'wellness', 'health', 'gaming', 'cross-functional', 'stakeholder',
  'roadmap', 'figma', 'notion', 'jira', 'team', 'budget', 'strategy', 'campaign', 'event',
  // Polish
  'marketing produktowy', 'wprowadzenie', 'kampani', 'analityk', 'badani', 'retencj', 'monetyzacj', 'partner',
  'strategi', 'treści', 'budżet', 'zespoł', 'lejek', 'aplikacj', 'użytkownik',
];

const STOP = new Set(('the and for with you our are will your have from that this who what about into their they them can all ' +
  'more work team role join able also both must nice skills experience years strong good great within across ' +
  'oraz który która które jest będzie dla przez pracy twoje nasz nasze jako także lub może mamy oferujemy wymagania').split(' '));

const BULLET = /^\s*([-•*–—▪●]|\d+[.)])\s+/;
const CRO = /\bCRO\b|conversion[- ]rate optimi[sz]|optymalizacj\w* konwersji/i;
const AB_PCT = /(\bA\/B\b|\bsplit[- ]test|\btest(y|ów)? A\/B)[^\n]*\d+\s?%|\d+\s?%[^\n]*\bA\/B\b/i;

export function isBanned(line: string): boolean {
  return CRO.test(line) || AB_PCT.test(line);
}

function words(s: string): Set<string> {
  return new Set(s.toLowerCase().split(/[^\p{L}\p{N}+#/-]+/u).filter((w) => w.length >= 4 && !STOP.has(w)));
}

export interface Tailored { text: string; matched: string[] }

export function tailorCv(base: string, vacancy: { title?: string | null; description?: string | null }): Tailored {
  const vac = `${vacancy.title ?? ''}\n${vacancy.description ?? ''}`.toLowerCase();
  const vacWords = words(vac);
  const vacTerms = TERMS.filter((t) => vac.includes(t));
  const matched = new Set<string>();

  const rel = (line: string): number => {
    const l = line.toLowerCase();
    let s = 0;
    for (const t of vacTerms) if (l.includes(t)) { s += 3; matched.add(t); }
    for (const w of words(l)) if (vacWords.has(w)) s += 1;
    return s;
  };

  // Split into blocks: a block is a run of non-bullet lines followed by its bullets.
  const lines = base.replace(/\r\n/g, '\n').split('\n').filter((l) => !isBanned(l));
  const out: string[] = [];
  let bullets: string[] = [];
  const flush = () => {
    const ranked = bullets.map((b, i) => ({ b, i, s: rel(b) })).sort((x, y) => y.s - x.s || x.i - y.i);
    out.push(...ranked.map((r) => r.b));
    bullets = [];
  };
  for (const line of lines) {
    if (BULLET.test(line)) { bullets.push(line); continue; }
    flush();
    out.push(isSkillLine(line) ? reorderList(line, rel) : line);
  }
  flush();

  return { text: out.join('\n').replace(/\n{3,}/g, '\n\n').trim(), matched: [...matched] };
}

// "Skills: A, B, C" or a line with 3+ comma/pipe/· separated items.
function isSkillLine(line: string): boolean {
  return (line.match(/[,|·;]/g) ?? []).length >= 2 && line.length < 400;
}

function reorderList(line: string, rel: (s: string) => number): string {
  const m = line.match(/^([^:]{1,40}:\s*)?(.*)$/)!;
  const head = m[1] ?? '';
  const sep = /·/.test(m[2]) ? ' · ' : /\|/.test(m[2]) ? ' | ' : /;/.test(m[2]) ? '; ' : ', ';
  const items = m[2].split(/\s*[,|·;]\s*/).filter(Boolean);
  const ranked = items.map((t, i) => ({ t, i, s: rel(t) })).sort((x, y) => y.s - x.s || x.i - y.i);
  return head + ranked.map((r) => r.t).join(sep);
}
