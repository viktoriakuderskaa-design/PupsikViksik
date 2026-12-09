import { parseRss } from '../rss.ts';
import type { RawVacancy } from '../types.ts';

// Djinni RSS, filtered by keyword. Query params to be verified once network access is allowed.
const KEYWORDS = ['product marketing', 'growth marketing', 'growth manager', 'retention', 'monetization'];

export async function collectDjinni(): Promise<RawVacancy[]> {
  const out = new Map<string, RawVacancy>();
  for (const kw of KEYWORDS) {
    const url = `https://djinni.co/jobs/rss/?all_keywords=${encodeURIComponent(kw)}`;
    const res = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (offer-bot)' } });
    if (!res.ok) throw new Error(`Djinni ${res.status}`);
    for (const it of parseRss(await res.text())) {
      out.set(it.guid, {
        source: 'djinni', externalId: it.guid, url: it.link, title: it.title,
        remote: /remote|віддален/i.test(it.description), description: it.description, publishedAt: it.pubDate,
      });
    }
  }
  return [...out.values()];
}
