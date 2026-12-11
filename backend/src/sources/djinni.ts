import { parseRss } from '../rss.ts';
import type { RawVacancy } from '../types.ts';
import { UA, KEYWORDS } from './walk.ts';

// Djinni RSS, filtered by keyword. Each feed gives only the latest jobs for its keyword,
// so we use the full shared keyword list (5 keywords returned the same ~186 jobs every day).

export async function collectDjinni(): Promise<RawVacancy[]> {
  const out = new Map<string, RawVacancy>();
  for (const kw of KEYWORDS) {
    const url = `https://djinni.co/jobs/rss/?all_keywords=${encodeURIComponent(kw)}`;
    const res = await fetch(url, { headers: UA });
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
