import type { RawVacancy } from '../types.ts';
import { parseRss, stripHtml } from '../rss.ts';
import { findObjects, str, UA } from './walk.ts';
import { MARKETING_TITLE, NOT_HER_ROLE } from './careers.ts';

// International remote job boards with public feeds meant to be read: Remotive (API), Jobicy (API),
// Himalayas (API) and We Work Remotely (RSS). Companies there hire across countries, so they fit her
// "international company" rule. Only jobs open to Europe / Poland / worldwide pass, and only her titles.
// Run from GitHub Actions (scripts/collect-gh.ts) together with DOU and career pages.

// Remote jobs say where the person may live. Europe, Poland, CET or "anywhere" fits; US-only, LATAM etc. do not.
const OPEN_TO_HER = /europe|\beu\b|emea|\bcet\b|poland|polska|warsaw|ukrain|anywhere|worldwide|global|\bcee\b/i;
export const openToHer = (where: string | undefined) => !where?.trim() || OPEN_TO_HER.test(where);

const clip = (s?: string) => (s ? stripHtml(s).slice(0, 6000) : undefined);
const herTitle = (t: string) => MARKETING_TITLE.test(t) && !NOT_HER_ROLE.test(t);
const keep = (v: RawVacancy) => herTitle(v.title) && openToHer(v.location);

export function parseRemotive(json: unknown): RawVacancy[] {
  return findObjects(json, (o) => typeof o.title === 'string' && typeof o.url === 'string' && 'company_name' in o).map((o) => ({
    source: 'remotive', externalId: str(o.id) ?? str(o.url)!, url: str(o.url)!, title: str(o.title)!.trim(),
    company: str(o.company_name), location: str(o.candidate_required_location), remote: true,
    salary: str(o.salary) || undefined, description: clip(str(o.description)), publishedAt: str(o.publication_date),
  })).filter(keep);
}

export function parseJobicy(json: unknown): RawVacancy[] {
  return findObjects(json, (o) => typeof o.jobTitle === 'string' && typeof o.url === 'string').map((o) => ({
    source: 'jobicy', externalId: str(o.id) ?? str(o.url)!, url: str(o.url)!, title: str(o.jobTitle)!.trim(),
    company: str(o.companyName), location: str(o.jobGeo), remote: true,
    description: clip([str(o.jobLevel), str(o.jobDescription) ?? str(o.jobExcerpt)].filter(Boolean).join('. ')), publishedAt: str(o.pubDate),
  })).filter(keep);
}

export function parseHimalayas(json: unknown): RawVacancy[] {
  return findObjects(json, (o) => typeof o.title === 'string' && typeof o.companyName === 'string').map((o) => {
    const where = Array.isArray(o.locationRestrictions) ? (o.locationRestrictions as unknown[]).map((x) => (typeof x === 'string' ? x : str((x as Record<string, unknown>)?.name))).filter(Boolean).join(', ') : '';
    const url = str(o.applicationLink) ?? str(o.guid) ?? '';
    const pub = o.pubDate;
    return {
      source: 'himalayas', externalId: str(o.guid) ?? url, url, title: str(o.title)!.trim(), company: str(o.companyName),
      location: where || 'Worldwide', remote: true,
      description: clip([Array.isArray(o.seniority) ? (o.seniority as string[]).join(', ') : str(o.seniority), str(o.description) ?? str(o.excerpt)].filter(Boolean).join('. ')),
      publishedAt: typeof pub === 'number' ? new Date(pub * 1000).toISOString() : str(pub),
    };
  }).filter((v) => v.url && keep(v));
}

/** We Work Remotely RSS: title is "Company: Role", the allowed region is in <region>. */
export function parseWwr(xml: string): RawVacancy[] {
  const regions = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(([, it]) => it.match(/<region>([\s\S]*?)<\/region>/i)?.[1]?.replace(/<!\[CDATA\[|\]\]>/g, '').trim());
  return parseRss(xml).map((it, i) => {
    const at = it.title.indexOf(': ');
    return {
      source: 'wwr', externalId: it.guid, url: it.link, title: (at > 0 ? it.title.slice(at + 2) : it.title).trim(),
      company: at > 0 ? it.title.slice(0, at).trim() : undefined, location: regions[i] || undefined, remote: true,
      description: it.description.slice(0, 6000), publishedAt: it.pubDate,
    };
  }).filter(keep);
}

const FEEDS: { url: string; parse: (body: string) => RawVacancy[] }[] = [
  { url: 'https://remotive.com/api/remote-jobs?category=marketing', parse: (b) => parseRemotive(JSON.parse(b)) },
  { url: 'https://jobicy.com/api/v2/remote-jobs?count=100&industry=marketing', parse: (b) => parseJobicy(JSON.parse(b)) },
  ...['product marketing', 'growth marketing', 'growth manager', 'lifecycle marketing'].map((q) => ({
    url: `https://himalayas.app/jobs/api/search?q=${encodeURIComponent(q)}`, parse: (b: string) => parseHimalayas(JSON.parse(b)),
  })),
  { url: 'https://weworkremotely.com/categories/remote-sales-and-marketing-jobs.rss', parse: parseWwr },
];

/** All boards; one board failing is logged and skipped, only all failing is an error. */
export async function collectRemote(log: (s: string) => void = () => undefined): Promise<RawVacancy[]> {
  const out = new Map<string, RawVacancy>();
  let failed = 0;
  for (const f of FEEDS) {
    try {
      const res = await fetch(f.url, { headers: { ...UA, accept: 'application/json, application/rss+xml, */*' }, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(String(res.status));
      const found = f.parse(await res.text());
      for (const v of found) out.set(`${v.source}:${v.externalId}`, v);
      log(`remote ${found.length} fit ${f.url}`);
    } catch (e) {
      failed += 1;
      log(`remote failed ${f.url}: ${e}`);
    }
  }
  if (failed === FEEDS.length) throw new Error('all remote boards failed');
  return [...out.values()];
}
