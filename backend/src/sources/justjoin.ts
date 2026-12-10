import type { RawVacancy } from '../types.ts';
import { findObjects, str, UA, KEYWORDS } from './walk.ts';

// JustJoin.it public listing API (used by its own web app). The old /offers path answers 404 now;
// the web app pages with /offers/by-cursor. We try that first and keep the old one as a fallback.
const BASES = ['https://api.justjoin.it/v2/user-panel/offers/by-cursor', 'https://api.justjoin.it/v2/user-panel/offers'];

export function parseJustJoin(json: unknown): RawVacancy[] {
  const offers = findObjects(json, (o) => typeof o.title === 'string' && typeof o.slug === 'string');
  return offers.map((o) => {
    const slug = str(o.slug)!;
    const loc = Array.isArray(o.multilocation) ? (o.multilocation as Record<string, unknown>[]).map((m) => str(m.city)).filter(Boolean).join(', ') : str(o.city);
    const wt = str(o.workplaceType) ?? '';
    const emp = Array.isArray(o.employmentTypes) ? (o.employmentTypes as Record<string, unknown>[]) : [];
    const sal = emp.find((e) => e.from && e.to);
    return {
      source: 'justjoin', externalId: slug, url: `https://justjoin.it/job-offer/${slug}`,
      title: str(o.title)!, company: str(o.companyName), location: [loc, wt].filter(Boolean).join(' · '),
      remote: /remote/i.test(wt), salary: sal ? `${sal.from}–${sal.to} ${str(sal.currency)?.toUpperCase() ?? ''} ${str(sal.type) ?? ''}`.trim() : undefined,
      description: [str(o.experienceLevel), ...(Array.isArray(o.requiredSkills) ? (o.requiredSkills as unknown[]).map((s) => (typeof s === 'string' ? s : str((s as Record<string, unknown>)?.name))) : [])].filter(Boolean).join(', '),
      publishedAt: str(o.publishedAt),
    };
  });
}

export async function collectJustJoin(): Promise<RawVacancy[]> {
  const out = new Map<string, RawVacancy>();
  const errors: string[] = [];
  for (const kw of KEYWORDS.slice(0, 5)) {
    const q = `keyword=${encodeURIComponent(kw)}&from=0&itemsCount=100&perPage=100&orderBy=DESC&sortBy=published`;
    let ok = false;
    for (const base of BASES) {
      const res = await fetch(`${base}?${q}`, { headers: { ...UA, accept: 'application/json', version: '2' } });
      if (!res.ok) { errors.push(`${res.status}`); continue; }
      for (const v of parseJustJoin(await res.json())) out.set(v.externalId, v);
      ok = true;
      break;
    }
    if (!ok && !out.size) throw new Error(`JustJoin ${[...new Set(errors)].join('/')}`);
  }
  return [...out.values()];
}
