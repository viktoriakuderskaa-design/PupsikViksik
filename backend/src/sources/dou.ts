import { parseRss } from '../rss.ts';
import type { RawVacancy } from '../types.ts';
import { UA } from './walk.ts';

// DOU publishes an RSS feed per category. Title format: "Role в Company, City".
// DOU answers 403 to Cloudflare Workers, so it is collected from GitHub Actions (scripts/collect-gh.ts).
// Marketing, plus Growth/Product-marketing roles that DOU files under Product Manager.
const FEEDS = [
  'https://jobs.dou.ua/vacancies/feeds/?category=Marketing',
  'https://jobs.dou.ua/vacancies/feeds/?category=Product%20Manager&search=growth',
  'https://jobs.dou.ua/vacancies/feeds/?search=product%20marketing',
];

export function parseDou(xml: string): RawVacancy[] {
  return parseRss(xml).map((it) => {
    // Last " в " separates role from company ("Київ" or "віддалено" after it must not break the split).
    const at = it.title.lastIndexOf(' в ');
    const [role, rest] = at > 0 ? [it.title.slice(0, at), it.title.slice(at + 3)] : [it.title, ''];
    const [company, ...loc] = rest.split(',');
    return {
      source: 'dou', externalId: it.guid, url: it.link, title: role.trim(),
      company: company?.trim(), location: loc.join(',').trim(),
      remote: /віддалено|remote/i.test(it.title + it.description),
      description: it.description, publishedAt: it.pubDate,
    };
  });
}

export async function collectDou(log: (s: string) => void = () => undefined): Promise<RawVacancy[]> {
  const out: RawVacancy[] = [];
  for (const url of FEEDS) {
    const res = await fetch(url, { headers: { ...UA, accept: 'application/rss+xml, application/xml, text/xml', 'accept-language': 'uk,en;q=0.8' } });
    log(`dou ${res.status} ${url}`);
    if (!res.ok) throw new Error(`DOU ${res.status}`);
    const seen = new Set(out.map((v) => v.externalId));
    out.push(...parseDou(await res.text()).filter((v) => !seen.has(v.externalId)));
  }
  return out;
}
