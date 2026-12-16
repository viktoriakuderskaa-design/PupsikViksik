import type { RawVacancy } from '../types.ts';
import { parseRss, stripHtml } from '../rss.ts';
import { UA } from './walk.ts';
import { companies, type Company } from './companies.ts';
import { UA_TITLE } from '../profile.ts';

// Company career pages, read through the public job feeds of their hiring systems
// (Greenhouse, Ashby, Lever, Workable, SmartRecruiters, Recruitee, Breezy, Teamtailor).
// No HTML scraping where a feed exists: feeds are stable and meant to be read.
// Runs from GitHub Actions (scripts/collect-gh.ts): ~70 companies is too many requests for one Worker run.

type Job = { id: string; title: string; url: string; location?: string; remote?: boolean; description?: string; publishedAt?: string };

// Company pages list every job, so the title filter is stricter than on job sites: only her roles
// (PMM, Growth, Monetization, Retention, Onboarding, plain marketing manager) and not channel or support work.
export const MARKETING_TITLE = /product marketing|\bpmm\b|growth|monetiz|retention|onboarding|activation|lifecycle|web2app|go-to-market|\bgtm\b|marketing (manager|specialist|lead)|marketingu|marketingowy|маркетолог|маркетинг|ретеншн|монетиз/i;
const CHANNEL_ROLE = /\bua\b|creative|design|legal|counsel|analyst|data|coordinator|influencer|\bppc\b|media buy|\bsmm\b|social media|content|affiliate|\bseo\b|\baso\b|e-?mail|\bcrm\b|engineer|developer|operations|employer brand|\bhr\b|recruit|partnership|payments?\b/i;
// Not her roles: traffic buying (User Acquisition, media buying, paid ads) and channel, support or tech work.
export const NOT_HER_ROLE = { test: (t: string) => UA_TITLE.test(t) || CHANNEL_ROLE.test(t) };

// Her places: Warsaw/Poland, Ukraine (UA products often hire remotely), remote Europe.
const KEEP_PLACE = /warsaw|warszawa|poland|polska|\bpl\b|ukrain|україн|kyiv|kiev|київ|lviv|львів|remote|віддален|zdaln|anywhere|europe|emea|\bcee\b|\beu\b|barcelona/i;
const FAR_ONLY = /\b(us|usa|united states|canada|latam|apac|asia|india|brazil|mexico|singapore|australia|philippines|argentina)\b|new york|san francisco|toronto|london only/i;

export function placeOk(location: string | undefined, remote?: boolean): boolean {
  const loc = (location ?? '').trim();
  if (!loc) return true;
  if (KEEP_PLACE.test(loc)) return !(FAR_ONLY.test(loc) && !/europe|emea|poland|ukrain|warsaw|warszawa|kyiv|lviv/i.test(loc));
  return Boolean(remote) && !FAR_ONLY.test(loc);
}

const clip = (s?: string): string | undefined => (s ? stripHtml(s).slice(0, 6000) : undefined);
const iso = (v: unknown) => (typeof v === 'number' ? new Date(v).toISOString() : typeof v === 'string' ? v : undefined);

async function json(url: string): Promise<any> {
  const res = await fetch(url, { headers: { ...UA, accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

// One parser per hiring system. Each takes the feed JSON/XML and the company's slug.
export const parsers = {
  greenhouse: (j: any, slug: string): Job[] => (j.jobs ?? []).map((x: any) => ({
    id: String(x.id), title: x.title, url: x.absolute_url, location: x.location?.name,
    description: clip(decodeEntities(decodeEntities(x.content ?? ''))), publishedAt: x.first_published ?? x.updated_at,
  })),
  ashby: (j: any): Job[] => (j.jobs ?? []).filter((x: any) => x.isListed !== false).map((x: any) => ({
    id: x.id, title: x.title, url: x.jobUrl,
    location: [x.location, ...(x.secondaryLocations ?? []).map((l: any) => l.location)].filter(Boolean).join('; ') + (x.workplaceType ? ` · ${x.workplaceType}` : ''),
    remote: Boolean(x.isRemote) || x.workplaceType === 'Remote', description: clip(x.descriptionPlain ?? x.descriptionHtml), publishedAt: x.publishedAt,
  })),
  lever: (j: any): Job[] => (Array.isArray(j) ? j : []).map((x: any) => ({
    id: x.id, title: x.text, url: x.hostedUrl,
    location: [...(x.categories?.allLocations ?? [x.categories?.location])].filter(Boolean).join('; ') + (x.workplaceType ? ` · ${x.workplaceType}` : ''),
    remote: x.workplaceType === 'remote', description: clip(x.descriptionPlain ?? x.description), publishedAt: iso(x.createdAt),
  })),
  workable: (j: any): Job[] => (j.jobs ?? []).map((x: any) => ({
    id: x.shortcode, title: x.title, url: x.url ?? x.shortlink,
    location: [x.city, x.country].filter(Boolean).join(', ') + (x.telecommuting ? ' · remote' : ''),
    remote: Boolean(x.telecommuting), description: clip(x.description), publishedAt: x.published_on,
  })),
  smartrecruiters: (j: any, slug: string): Job[] => (j.content ?? []).map((x: any) => ({
    id: x.id, title: x.name, url: `https://jobs.smartrecruiters.com/${slug}/${x.id}`,
    location: [x.location?.city, x.location?.country].filter(Boolean).join(', ') + (x.location?.remote ? ' · remote' : ''),
    remote: Boolean(x.location?.remote), publishedAt: x.releasedDate,
  })),
  recruitee: (j: any): Job[] => (j.offers ?? []).map((x: any) => ({
    id: String(x.id), title: x.title, url: x.careers_url,
    location: [x.location, x.remote ? 'remote' : ''].filter(Boolean).join(' · '), remote: Boolean(x.remote),
    description: clip(`${x.description ?? ''} ${x.requirements ?? ''}`), publishedAt: x.published_at,
  })),
  breezy: (j: any): Job[] => (Array.isArray(j) ? j : []).map((x: any) => ({
    id: x.id, title: x.name, url: x.url, location: [x.location?.name, x.location?.is_remote ? 'remote' : ''].filter(Boolean).join(' · '),
    remote: Boolean(x.location?.is_remote), publishedAt: x.published_date,
  })),
  teamtailor: (xml: string): Job[] => parseRss(xml).map((it) => {
    const raw = xml.slice(xml.indexOf(it.link));
    const city = raw.match(/<tt:city>([^<]*)<\/tt:city>/)?.[1];
    const remote = /<remoteStatus>(fully|hybrid)/i.test(raw.slice(0, 3000)) || /remote/i.test(it.title);
    return { id: it.guid, title: it.title, url: it.link, location: [city, remote ? 'remote' : ''].filter(Boolean).join(' · '), remote, description: it.description, publishedAt: it.pubDate };
  }),
};

async function text(url: string, lang = 'en,pl;q=0.8'): Promise<string> {
  const res = await fetch(url, { headers: { ...UA, accept: 'text/html', 'accept-language': lang }, signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.text();
}

/** The company's own page on DOU: every vacancy it has, not only the Marketing category. */
export function parseDouCompany(html: string): Job[] {
  return [...html.matchAll(/<li class="l-vacancy[\s\S]*?<\/li>/g)].map(([li]): Job | null => {
    const a = li.match(/<a class="vt"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/);
    if (!a) return null;
    const cities = stripHtml(decodeEntities(li.match(/<span class="cities"[^>]*>([\s\S]*?)<\/span>/)?.[1] ?? ''));
    const info = stripHtml(decodeEntities(li.match(/<div class="sh-info"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? ''));
    return { id: a[1].match(/vacancies\/(\d+)/)?.[1] ?? a[1], title: stripHtml(decodeEntities(decodeEntities(a[2]))), url: a[1].split('?')[0],
      location: cities, remote: /віддалено|remote/i.test(cities), description: info };
  }).filter((j): j is Job => j !== null);
}

/** A plain careers page: every link to a single job; the title is the link's first line of text. */
export function parseLinks(html: string, page: string, link: RegExp): Job[] {
  const out = new Map<string, Job>();
  for (const m of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const href = decodeEntities(m[1]);
    if (!link.test(href)) continue;
    const url = new URL(href, page).toString();
    if (url.replace(/\/$/, '') === page.replace(/\/$/, '') || out.has(url)) continue;
    const lines = m[2].split(/<[^>]+>/).map((t) => decodeEntities(t).replace(/\s+/g, ' ').trim()).filter((t) => t.length > 2);
    const fromUrl = decodeURIComponent(url.replace(/\/$/, '').split('/').pop() ?? '').replace(/[.-]\d+$/, '').replace(/[-_]+/g, ' ');
    // The first line of at least two words (a single word is usually the department, e.g. "Marketing").
    const title = lines.find((t) => /\s/.test(t) && !/^(apply|more|details|learn more|view|детальніше|докладніше)\b/i.test(t)) ?? fromUrl;
    out.set(url, { id: url.replace(/^https?:\/\/[^/]+/, ''), title, url, location: lines.filter((t) => t !== title).join(' · ').slice(0, 120) || undefined });
  }
  return [...out.values()];
}

/** Text of a single job page without menus, scripts and footers: what the scorer reads. */
async function pageText(url: string): Promise<string | undefined> {
  const html = await text(url).catch(() => null);
  if (!html) return undefined;
  const body = html.replace(/<(script|style|nav|header|footer|svg|noscript)\b[\s\S]*?<\/\1>/gi, ' ');
  return clip(decodeEntities(body));
}

function decodeEntities(s: string) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
}

async function fetchJobs(c: Company): Promise<Job[]> {
  const s = c.slug;
  switch (c.ats) {
    case 'greenhouse': return parsers.greenhouse(await json(`https://boards-api.greenhouse.io/v1/boards/${s}/jobs?content=true`), s);
    case 'greenhouse-eu': return parsers.greenhouse(await json(`https://boards-api.eu.greenhouse.io/v1/boards/${s}/jobs?content=true`), s);
    case 'ashby': return parsers.ashby(await json(`https://api.ashbyhq.com/posting-api/job-board/${s}`));
    case 'lever': return parsers.lever(await json(`https://api.lever.co/v0/postings/${s}?mode=json`));
    case 'lever-eu': return parsers.lever(await json(`https://api.eu.lever.co/v0/postings/${s}?mode=json`));
    case 'workable': return parsers.workable(await json(`https://apply.workable.com/api/v1/widget/accounts/${s}?details=true`));
    case 'smartrecruiters': return parsers.smartrecruiters(await json(`https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=100`), s);
    case 'recruitee': return parsers.recruitee(await json(`https://${s.includes('.') ? s : `${s}.recruitee.com`}/api/offers/`)); // a dot = the company's own domain
    case 'breezy': return parsers.breezy(await json(`https://${s}.breezy.hr/json`));
    case 'dou': return parseDouCompany(await text(`https://jobs.dou.ua/companies/${s}/vacancies/`, 'uk,en;q=0.8'));
    case 'html': return parseLinks(await text(c.page!), c.page!, c.link!);
    case 'teamtailor': {
      const res = await fetch(`https://${s}.teamtailor.com/jobs.rss`, { headers: UA, signal: AbortSignal.timeout(20000) });
      if (!res.ok) throw new Error(`${res.status} teamtailor ${s}`);
      return parsers.teamtailor(await res.text());
    }
  }
}

/** Some lists have no job text: read the single job page, only for the few marketing jobs that pass. */
async function addDetail(c: Company, j: Job): Promise<Job> {
  if (j.description) return j;
  if (c.ats === 'html' || c.ats === 'dou' || c.ats === 'breezy') return { ...j, description: await pageText(j.url) };
  if (c.ats !== 'smartrecruiters') return j;
  const d = await json(`https://api.smartrecruiters.com/v1/companies/${c.slug}/postings/${j.id}`).catch(() => null);
  const sec = d?.jobAd?.sections;
  return sec ? { ...j, description: clip([sec.jobDescription?.text, sec.qualifications?.text].join(' ')) } : j;
}

export function toVacancy(c: Company, j: Job): RawVacancy {
  return {
    source: 'careers', externalId: `${c.slug}:${j.id}`, url: j.url, title: j.title.trim(), company: c.name,
    location: j.location || undefined, remote: j.remote ?? /remote/i.test(j.location ?? ''),
    description: [c.niche, j.description].filter(Boolean).join('. '), publishedAt: j.publishedAt,
  };
}

/** Marketing jobs in her places from every company in the list. One company failing does not stop the rest. */
export async function collectCareers(log: (s: string) => void = () => undefined, list: Company[] = companies): Promise<RawVacancy[]> {
  const out: RawVacancy[] = [];
  const failed: string[] = [];
  // A few companies at a time: polite to the feeds, still fast.
  for (let i = 0; i < list.length; i += 6) {
    await Promise.all(list.slice(i, i + 6).map(async (c) => {
      try {
        const jobs = await fetchJobs(c);
        const fit = jobs.filter((j) => j.title && MARKETING_TITLE.test(j.title) && !NOT_HER_ROLE.test(j.title) && placeOk(j.location, j.remote));
        for (const j of fit) out.push(toVacancy(c, await addDetail(c, j)));
        log(`careers ${c.name}: ${jobs.length} jobs, ${fit.length} marketing in her places`);
      } catch (e) {
        failed.push(c.name);
        log(`careers ${c.name}: ${e}`);
      }
    }));
  }
  if (failed.length === list.length) throw new Error(`all career pages failed`);
  if (failed.length) log(`careers failed: ${failed.join(', ')}`);
  return out;
}
