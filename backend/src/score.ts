import { profile } from './profile.ts';
import type { RawVacancy, Scored } from './types.ts';

const has = (text: string, words: string[]) => words.filter((w) => text.includes(w));

export function score(v: RawVacancy): Scored {
  const title = v.title.toLowerCase();
  const text = `${v.title} ${v.company ?? ''} ${v.location ?? ''} ${v.description ?? ''}`.toLowerCase();

  for (const ex of profile.excludeTitle) if (ex.re.test(v.title)) return { score: 0, tier: null, reasons: [], excluded: ex.why };
  for (const ex of profile.exclude) if (ex.re.test(text)) return { score: 0, tier: null, reasons: [], excluded: ex.why };

  const reasons: string[] = [];
  let s = 0;

  const roles = has(title, profile.roles);
  if (roles.length) { s += 40; reasons.push(`роль: ${roles[0]}`); }
  else if (has(text, profile.roles).length) { s += 15; reasons.push('роль згадана в описі'); }

  const niches = has(text, profile.niches);
  if (niches.length) { s += Math.min(25, niches.length * 10); reasons.push(`ніша: ${niches.slice(0, 3).join(', ')}`); }

  const stack = profile.stack.filter((g) => g.words.some((w) => text.includes(w))).map((g) => g.name);
  if (stack.length) { s += Math.min(25, stack.length * 5); reasons.push(`стек: ${stack.slice(0, 4).join(', ')}`); }

  const badLevel = has(title, profile.levels.bad);
  if (badLevel.length) { s -= 25; reasons.push(`рівень: ${badLevel[0].trim()}`); }
  else if (has(title, profile.levels.good).length) { s += 10; reasons.push('рівень підходить'); }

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
