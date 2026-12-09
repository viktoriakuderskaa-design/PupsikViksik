import { parseRss } from '../rss.ts';
import type { RawVacancy } from '../types.ts';

// DOU publishes an RSS feed per category. Title format: "Role в Company, City".
const FEEDS = ['https://jobs.dou.ua/vacancies/feeds/?category=Marketing'];

export async function collectDou(): Promise<RawVacancy[]> {
  const out: RawVacancy[] = [];
  for (const url of FEEDS) {
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (offer-bot)' } });
    if (!res.ok) throw new Error(`DOU ${res.status}`);
    for (const it of parseRss(await res.text())) {
      const [role, rest = ''] = it.title.split(/ в (?=[^в]*$)/);
      const [company, ...loc] = rest.split(',');
      out.push({
        source: 'dou', externalId: it.guid, url: it.link, title: role.trim(),
        company: company?.trim(), location: loc.join(',').trim(),
        remote: /віддалено|remote/i.test(it.title + it.description),
        description: it.description, publishedAt: it.pubDate,
      });
    }
  }
  return out;
}
