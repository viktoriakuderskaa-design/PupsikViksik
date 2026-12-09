import type { RawVacancy } from '../types.ts';
import { findObjects, str, UA } from './walk.ts';

// NoFluffJobs search API (used by its own web app): POST with category criteria.
const URL_ = 'https://nofluffjobs.com/api/search/posting?page=1&salaryCurrency=PLN&salaryPeriod=month&region=pl';

export function parseNoFluff(json: unknown): RawVacancy[] {
  const posts = findObjects(json, (o) => typeof o.title === 'string' && typeof o.url === 'string' && ('name' in o || 'company' in o));
  return posts.map((o) => {
    const places = ((o.location as Record<string, unknown>)?.places as Record<string, unknown>[] | undefined) ?? [];
    const cities = [...new Set(places.map((p) => str(p.city)).filter(Boolean))].slice(0, 3).join(', ');
    const remote = Boolean((o.location as Record<string, unknown>)?.fullyRemote) || /remote/i.test(cities);
    const s = o.salary as Record<string, unknown> | undefined;
    return {
      source: 'nofluff', externalId: str(o.id) ?? str(o.url)!, url: `https://nofluffjobs.com/pl/job/${str(o.url)}`,
      title: str(o.title)!, company: str(o.name) ?? str((o.company as Record<string, unknown>)?.name),
      location: cities || undefined, remote,
      salary: s?.from ? `${s.from}–${s.to} ${str(s.currency) ?? ''} ${str(s.type) ?? ''}`.trim() : undefined,
      description: [str(o.category), str(o.seniority), ...(Array.isArray(o.seniority) ? (o.seniority as string[]) : [])].filter(Boolean).join(', '),
      publishedAt: typeof o.posted === 'number' ? new Date(o.posted).toISOString() : undefined,
    };
  });
}

export async function collectNoFluff(): Promise<RawVacancy[]> {
  const res = await fetch(URL_, {
    method: 'POST',
    headers: { ...UA, 'content-type': 'application/infiniteSearch+json', accept: 'application/json' },
    body: JSON.stringify({ criteriaSearch: { category: ['marketing', 'product-management'] }, page: 1, pageSize: 200 }),
  });
  if (!res.ok) throw new Error(`NoFluff ${res.status}`);
  return parseNoFluff(await res.json());
}
