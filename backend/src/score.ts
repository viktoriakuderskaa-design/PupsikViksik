import { profile, UA_TEXT } from './profile.ts';
import type { RawVacancy, Scored } from './types.ts';

const IGAMING = /igaming|i-gaming|gambl|casino|казино|sportsbook|\bbetting\b|беттінг|букмекер|sweepstake|\bplayers?'? lifecycle|гравц|депозит/i;
const has = (text: string, words: string[]) => words.filter((w) => text.includes(w));

export function score(v: RawVacancy): Scored {
  const title = v.title.toLowerCase();
  const text = `${v.title} ${v.company ?? ''} ${v.location ?? ''} ${v.description ?? ''}`.toLowerCase();

  for (const ex of profile.excludeTitle) if (ex.re.test(v.title)) return { score: 0, tier: null, reasons: [], excluded: ex.why };
  if (profile.excludeCompany.test(v.company ?? '')) return { score: 0, tier: null, reasons: [], excluded: 'компанія, яку ти відхилила' };
  for (const ex of profile.exclude) if (ex.re.test(text)) return { score: 0, tier: null, reasons: [], excluded: ex.why };

  // "Growth Manager" whose job is buying ad traffic: user acquisition all over the text, or media buying.
  const uaMentions = (text.match(/user acquisition|\bua (campaigns?|team|managers?|strateg\w*)\b/g) ?? []).length;
  if (!/product marketing|\bpmm\b|lifecycle|onboarding|retention|product manager/i.test(v.title) && (uaMentions >= 3 || UA_TEXT.test(text)))
    return { score: 0, tier: null, reasons: [], excluded: 'закупівля трафіку (UA / media buying)' };

  // iGaming is fine for PMM/Growth; its CRM/retention/VIP jobs (player bonuses, deposits) are not her profile.
  if (IGAMING.test(text) && /retention|crm|vip|email|lifecycle|ретеншн|утриман/i.test(v.title))
    return { score: 0, tier: null, reasons: [], excluded: 'CRM-ретеншн в iGaming' };

  // She has 4 years in marketing overall: 5+ is out, 4 is a stretch, up to 3 fits.
  const years = yearsRequired(`${v.title} ${v.description ?? ''}`);
  if (years !== null && years >= 5) return { score: 0, tier: null, reasons: [], excluded: `досвід ${years}+ років` };

  const reasons: string[] = [];
  let s = 0;
  if (years !== null) {
    reasons.push(`досвід: ${years}+ ${years === 1 ? 'рік' : years < 5 && Number.isInteger(years) ? 'роки' : 'років'}`);
    s += years >= 4 ? -5 : 5;
  }

  const roles = has(title, profile.roles);
  if (roles.length) { s += 40; reasons.push(`роль: ${roles[0]}`); }
  else if (has(title, profile.generalRoles).length) { s += 25; reasons.push('роль: маркетинг'); }
  else if (has(text, profile.roles).length) { s += 15; reasons.push('роль згадана в описі'); }

  const niches = has(text, profile.niches);
  if (niches.length) { s += Math.min(25, niches.length * 10); reasons.push(`ніша: ${niches.slice(0, 3).join(', ')}`); }

  const stack = profile.stack.filter((g) => g.words.some((w) => text.includes(w))).map((g) => g.name);
  if (stack.length) { s += Math.min(25, stack.length * 5); reasons.push(`стек: ${stack.slice(0, 4).join(', ')}`); }

  const badLevel = has(title, profile.levels.bad);
  if (badLevel.length) { s -= 25; reasons.push(`рівень: ${badLevel[0].trim()}`); }
  else if (has(title, profile.levels.good).length) { s += 10; reasons.push('рівень підходить'); }

  // Email/CRM-only roles are channel work, not PMM/Growth: keep them, but below.
  if (/\bcrm\b|e-?mail|розсил|direct-марк/i.test(v.title)) { s -= 20; reasons.push('CRM / email, не PMM'); }

  const loc = has(`${v.location ?? ''} ${v.remote ? 'remote' : ''}`.toLowerCase(), profile.locations);
  if (loc.length) { s += 15; reasons.push(`локація: ${loc[0]}`); }

  if (/polish|polski|ukrainian|українськ/.test(text)) { s += 5; reasons.push('мова — перевага'); }

  s = Math.max(0, Math.min(100, s));
  // Tier A: strong match worth a custom growth hypothesis; Tier B: auto draft.
  const tier = s >= 75 ? 'A' : s >= 50 ? 'B' : null;
  return { score: s, tier, reasons };
}

export function agencyFlag(v: RawVacancy): 'against' | 'unknown' {
  return profile.agencyAgainst.test(v.description ?? '') ? 'against' : 'unknown';
}

/** Posting date as ISO (sources give RFC 822 or ISO), or null. */
export function isoDate(d?: string | null): string | null {
  if (!d) return null;
  const t = Date.parse(d);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
}

// "5+ years of experience", "від 3 років досвіду", "min. 5 lat doświadczenia", "1.5–3 years in CRM".
// Returns the lowest number of each requirement, the highest across requirements, or null.
const YEARS = /(\d{1,2}(?:[.,]\d)?)\s*(?:\+|[-–]\s*\d{1,2}(?:[.,]\d)?\+?)?\s*(?:-?х\s*)?(years?|yrs|років|роки|року|рік|lat|lata|roku)(?!\p{L})/giu;
const AFTER = /^[\s\S]{0,3}(of|in|on|with|or more|experience|hands|practical|в|у|досвіду|досвід|роботи|на позиції|практичн|doświadcz|w |na stanowisk)/iu;
const BEFORE = /(від|at least|minimum|min\.?|не менше|щонайменше|minimum|co najmniej|experience:?|досвід[^.]{0,25}|requirements:?[^.]{0,10}|вимоги:?[^.]{0,10})\s*$/iu;
export function yearsRequired(text: string): number | null {
  const t = text.replace(/&nbsp;/g, ' ');
  let best: number | null = null;
  for (const m of t.matchAll(YEARS)) {
    const n = Number(m[1].replace(',', '.'));
    if (!(n > 0 && n <= 15)) continue;
    const after = t.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 30);
    const before = t.slice(Math.max(0, (m.index ?? 0) - 40), m.index);
    if (/^\s*(на ринку|on the market|ми |we |in business)/iu.test(after)) continue;
    if (!AFTER.test(after) && !BEFORE.test(before)) continue;
    best = best === null ? n : Math.max(best, n);
  }
  return best;
}

/** "Retention Manager at BET Family" -> "BET Family". */
export function companyFromTitle(t: string): string | null {
  const s = t.replace(/&amp;/g, '&').replace(/&#39;|&#x27;/g, "'").replace(/\s*[–-]\s*Djinni\s*$/i, '');
  const i = s.lastIndexOf(' at ');
  return i > 0 ? s.slice(i + 4).trim() || null : null;
}
