import type { RawVacancy } from '../types.ts';
import { findObjects, str, UA } from './walk.ts';

// Pracuj.pl has no public API: read the JSON the search page embeds in __NEXT_DATA__.
const SEARCHES = [
  'https://www.pracuj.pl/praca/product%20marketing;kw',
  'https://www.pracuj.pl/praca/growth%20marketing;kw',
  'https://www.pracuj.pl/praca/marketing%20manager;kw/warszawa;wp?rd=30',
  'https://www.pracuj.pl/praca/growth%20manager;kw',
  'https://www.pracuj.pl/praca/lifecycle%20marketing;kw',
  'https://www.pracuj.pl/praca/retention%20marketing;kw',
];

export function parsePracuj(html: string): RawVacancy[] {
  const m = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (!m) throw new Error('Pracuj: no __NEXT_DATA__ (blocked or layout changed)');
  const groups = findObjects(JSON.parse(m[1]), (o) => typeof o.jobTitle === 'string' && Array.isArray(o.offers));
  return groups.flatMap((g) => {
    const first = (g.offers as Record<string, unknown>[])[0] ?? {};
    const url = str(first.offerAbsoluteUri) ?? str(g.offerAbsoluteUri);
    if (!url) return [];
    const modes = Array.isArray(g.workModes) ? (g.workModes as string[]).join(', ') : '';
    return [{
      source: 'pracuj', externalId: str(first.partitionId) ?? str(g.groupId) ?? url, url,
      title: str(g.jobTitle)!, company: str(g.companyName),
      location: [str(first.displayWorkplace), modes].filter(Boolean).join(' · ') || undefined,
      remote: /remote|zdaln/i.test(modes), salary: str(g.salaryDisplayText),
      description: [str(g.jobDescription), Array.isArray(g.positionLevels) ? (g.positionLevels as string[]).join(', ') : ''].filter(Boolean).join(' '),
      publishedAt: str(g.lastPublicated),
    }];
  });
}

export async function collectPracuj(): Promise<RawVacancy[]> {
  const out = new Map<string, RawVacancy>();
  for (const url of SEARCHES) {
    const res = await fetch(url, { headers: { ...UA, accept: 'text/html' } });
    if (!res.ok) throw new Error(`Pracuj ${res.status}`);
    for (const v of parsePracuj(await res.text())) out.set(v.externalId, v);
  }
  return [...out.values()];
}
