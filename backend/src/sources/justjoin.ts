import type { RawVacancy } from '../types.ts';
import { findObjects, str, UA, KEYWORDS } from './walk.ts';

// JustJoin.it has no documented API. Its web app's JSON paths change, so we try a few in order,
// The candidate-api path worked on 11 Dec 2026. We fall back to reading the offers embedded in the search page itself.
const kwq = (kw: string) => encodeURIComponent(kw);
const API_URLS = (kw: string) => [
  `https://justjoin.it/api/candidate-api/offers?keywords=${kwq(kw)}&from=0&itemsCount=100&orderBy=descending&sortBy=publishedAt`,
  `https://api.justjoin.it/v2/user-panel/offers/by-cursor?keyword=${kwq(kw)}&from=0&itemsCount=100&orderBy=DESC&sortBy=published`,
  `https://api.justjoin.it/v2/user-panel/offers?keyword=${kwq(kw)}&perPage=100&orderBy=DESC&sortBy=published`,
];
const PAGE_URL = (kw: string) => `https://justjoin.it/job-offers/all-locations?keyword=${kwq(kw)}&orderBy=DESC&sortBy=published`;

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

/** Offers embedded in the search page: __NEXT_DATA__ JSON, or Next.js streamed data (escaped JSON in script strings). */
export function parseJustJoinPage(html: string): RawVacancy[] {
  const nd = html.match(/<script id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/);
  if (nd) { const v = parseJustJoin(JSON.parse(nd[1])); if (v.length) return v; }
  const text = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\');
  const out = new Map<string, RawVacancy>();
  const field = (win: string, k: string) => win.match(new RegExp(`"${k}":"([^"]*)"`))?.[1];
  for (const m of text.matchAll(/"slug":"([a-z0-9-]{8,})"/g)) {
    const i = m.index ?? 0;
    const win = text.slice(Math.max(0, i - 1500), i + 1500);
    const title = field(win, 'title');
    if (!title || out.has(m[1])) continue;
    const wt = field(win, 'workplaceType') ?? '';
    out.set(m[1], {
      source: 'justjoin', externalId: m[1], url: `https://justjoin.it/job-offer/${m[1]}`, title,
      company: field(win, 'companyName'), location: [field(win, 'city'), wt].filter(Boolean).join(' · ') || undefined,
      remote: /remote/i.test(wt), description: field(win, 'experienceLevel'), publishedAt: field(win, 'publishedAt'),
    });
  }
  return [...out.values()];
}

export async function collectJustJoin(log: (s: string) => void = () => undefined): Promise<RawVacancy[]> {
  const out = new Map<string, RawVacancy>();
  const errors = new Set<string>();
  for (const kw of KEYWORDS.slice(0, 5)) {
    let got = false;
    for (const url of API_URLS(kw)) {
      const res = await fetch(url, { headers: { ...UA, accept: 'application/json', version: '2' } });
      log(`justjoin ${res.status} ${url}`);
      if (!res.ok) { errors.add(String(res.status)); continue; }
      const found = parseJustJoin(await res.json().catch(() => null));
      for (const v of found) out.set(v.externalId, v);
      got = true;
      break;
    }
    if (got) continue;
    const res = await fetch(PAGE_URL(kw), { headers: { ...UA, accept: 'text/html' } });
    log(`justjoin page ${res.status}`);
    if (!res.ok) { errors.add(`page ${res.status}`); continue; }
    const found = parseJustJoinPage(await res.text());
    log(`justjoin page offers ${found.length}`);
    for (const v of found) out.set(v.externalId, v);
  }
  if (!out.size && errors.size) throw new Error(`JustJoin ${[...errors].join('/')}`);
  return [...out.values()];
}
