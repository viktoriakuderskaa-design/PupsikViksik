// Finds which hiring system (ATS) a company uses, so it can be added to src/sources/companies.ts.
// Tries the public job APIs with a few name guesses and reads the careers page for ATS links.
// Usage: node --experimental-strip-types scripts/discover-careers.ts [name ...]
const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36' };

const CANDIDATES: [string, string[], string[]][] = [
  // [name, slug guesses, careers pages]
  ['Bending Spoons', ['bendingspoons', 'bending-spoons'], ['https://jobs.bendingspoons.com']],
  ['HelloFresh', ['hellofresh', 'hellofreshgroup'], ['https://careers.hellofresh.com']],
  ['Klarna', ['klarna'], ['https://www.klarna.com/careers/']],
  ['Bolt', ['bolt', 'boltteam', 'bolt-eu'], ['https://bolt.eu/en/careers/positions/']],
  ['Wolt', ['wolt'], ['https://careers.wolt.com/en/jobs']],
  ['Glovo', ['glovo', 'glovoapp'], ['https://jobs.glovoapp.com']],
  ['OLX', ['olx', 'olxgroup'], ['https://careers.olx.com']],
  ['InPost', ['inpost', 'inpostgroup'], ['https://inpost.pl/kariera']],
  ['ElevenLabs', ['elevenlabs'], ['https://elevenlabs.io/careers']],
  ['Flo Health', ['flohealth', 'flo-health', 'flo'], ['https://flo.health/careers']],
  ['Simple', ['simple', 'simpleapp', 'simple-life', 'simplelife'], ['https://simple.life/careers']],
  ['Palta', ['palta', 'paltaltd'], ['https://palta.com/careers']],
  ['Bitpanda', ['bitpanda'], ['https://careers.bitpanda.com']],
  ['Omni Calculator', ['omnicalculator', 'omni-calculator', 'omni'], ['https://www.omnicalculator.com/careers']],
  ['Vinted', ['vinted'], ['https://careers.vinted.com']],
  ['Revolut', ['revolut'], ['https://www.revolut.com/careers/']],
  ['Superhuman (Grammarly)', ['superhuman', 'grammarly', 'superhumanplatform'], ['https://superhuman.com/company/careers/jobs']],
  ['CD Projekt', ['cdprojektred', 'cdprojekt'], ['https://www.cdprojektred.com/en/jobs']],
  ['Infermedica', ['infermedica'], ['https://infermedica.com/careers']],
  ['Busuu', ['busuu'], ['https://www.busuu.com/en/careers']],
  ['Babbel', ['babbel'], ['https://jobs.babbel.com']],
  ['Allegro', ['allegro', 'allegrogroup'], ['https://jobs.allegro.eu']],
  ['Just Eat Takeaway', ['justeattakeaway', 'jet'], ['https://careers.justeattakeaway.com']],
  ['Kiwi.com', ['kiwicom'], []],
  ['Miro', ['miro', 'realtimeboard'], []],
  ['Picsart', ['picsart'], ['https://picsart.com/careers/']],
  ['Lingoda', ['lingoda'], ['https://www.lingoda.com/en/careers/']],
  ['Taxfix', ['taxfix'], []],
  ['N26', ['n26'], []],
  ['Wise', ['wise', 'transferwise'], []],
  ['Uber', ['uber'], []],
  ['Zalando', ['zalando'], []],
  ['GetYourGuide', ['getyourguide'], []],
  ['Tier Dott', ['dott', 'ridedott', 'tier'], []],
  ['Spotify', ['spotify'], []],
  ['Lime', ['lime', 'limebike'], []],
];

type Hit = { ats: string; slug: string; jobs: number };
const get = async (url: string, init?: RequestInit) => {
  try {
    const r = await fetch(url, { ...init, headers: { ...UA, accept: 'application/json', ...(init?.headers ?? {}) }, signal: AbortSignal.timeout(15000), redirect: 'follow' });
    return r;
  } catch { return null; }
};
const sample = (j: any): string => {
  const arr = Array.isArray(j) ? j : (['jobs', 'offers', 'content', 'results', 'postings', 'data'].map((k) => j?.[k]).find(Array.isArray) ?? []);
  return arr.slice(0, 3).map((x: any) => `${x.title ?? x.name ?? x.text} @ ${JSON.stringify(x.location?.name ?? x.location ?? x.locationName ?? x.city ?? x.categories?.location ?? '').slice(0, 50)}`).join(' | ');
};
const count = (j: any): number => {
  if (Array.isArray(j)) return j.length;
  for (const k of ['jobs', 'offers', 'content', 'results', 'postings', 'data']) if (Array.isArray(j?.[k])) return j[k].length;
  return -1;
};

const PROBES: [string, (s: string) => [string, RequestInit?]][] = [
  ['greenhouse', (s) => [`https://boards-api.greenhouse.io/v1/boards/${s}/jobs`]],
  ['greenhouse-eu', (s) => [`https://boards-api.eu.greenhouse.io/v1/boards/${s}/jobs`]],
  ['lever', (s) => [`https://api.lever.co/v0/postings/${s}?mode=json`]],
  ['lever-eu', (s) => [`https://api.eu.lever.co/v0/postings/${s}?mode=json`]],
  ['ashby', (s) => [`https://api.ashbyhq.com/posting-api/job-board/${s}`]],
  ['workable', (s) => [`https://apply.workable.com/api/v1/widget/accounts/${s}`]],
  ['smartrecruiters', (s) => [`https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=100`]],
  ['recruitee', (s) => [`https://${s}.recruitee.com/api/offers/`]],
  ['breezy', (s) => [`https://${s}.breezy.hr/json`]],
  ['personio', (s) => [`https://${s}.jobs.personio.de/xml`]],
  ['teamtailor', (s) => [`https://${s}.teamtailor.com/jobs.rss`]],
];

const ATS_IN_HTML = /(boards(?:-api)?\.greenhouse\.io\/(?:embed\/job_board\?for=)?[\w-]+|job-boards(?:\.eu)?\.greenhouse\.io\/[\w-]+|jobs(?:\.eu)?\.lever\.co\/[\w-]+|jobs\.ashbyhq\.com\/[\w.-]+|apply\.workable\.com\/[\w-]+|[\w-]+\.workable\.com|jobs\.smartrecruiters\.com\/[\w-]+|careers\.smartrecruiters\.com\/[\w-]+|[\w-]+\.recruitee\.com|[\w-]+\.breezy\.hr|[\w-]+\.jobs\.personio\.(?:de|com)|[\w-]+\.teamtailor\.com|jobs\.dou\.ua\/companies\/[\w-]+|[\w-]+\.bamboohr\.com|jobs\.jobvite\.com\/[\w-]+|[\w-]+\.myworkdayjobs\.com|[\w-]+\.pinpointhq\.com|[\w-]+\.hire\.trakstar\.com|app\.peopleforce\.io\/[\w\/-]+|[\w-]+\.peopleforce\.io|careers\.hireology|[\w-]+\.kekahire\.com|[\w-]+\.homerun\.co|[\w-]+\.join\.com|join\.com\/companies\/[\w-]+|hrmos|[\w-]+\.freshteam\.com|[\w-]+\.zohorecruit\.\w+|[\w-]+\.applytojob\.com|[\w-]+\.rippling-ats\.com|ats\.rippling\.com\/[\w-]+|[\w-]+\.icims\.com|[\w-]+\.taleo\.net|jobs\.jobylon\.com|[\w-]+\.hrtech|hurma\.work|[\w-]+\.hurma\.work|[\w-]+\.talentlyft\.com|[\w-]+\.comeet\.(?:co|com)|comeet\.com\/jobs\/[\w-]+\/[\w.]+|[\w-]+\.jobs\.recrooit|[\w-]+\.eightfold\.ai)/gi;

const only = process.argv.slice(2).map((s) => s.toLowerCase());
const list = only.length ? CANDIDATES.filter(([n]) => only.some((o) => n.toLowerCase().includes(o))) : CANDIDATES;
const seen = new Set<string>();
await Promise.all(list.map(async ([name, slugs, pages]) => {
  if (seen.has(name)) return; seen.add(name);
  const hits: Hit[] = [];
  const samples: string[] = [];
  await Promise.all(slugs.flatMap((slug) => PROBES.map(async ([ats, mk]) => {
    const [url, init] = mk(slug);
    const r = await get(url, init);
    if (!r || !r.ok) return;
    const body = await r.text();
    let n = -1;
    try { const j = JSON.parse(body); n = count(j); if (n > 0) samples.push(`${ats}:${slug} ` + sample(j)); } catch { n = (body.match(/<item>|<position>/g) ?? []).length; if (!/<item>|<position>|<rss|workzag/i.test(body)) return; }
    hits.push({ ats, slug, jobs: n });
  })));
  const links = new Set<string>();
  const pageStatus: string[] = [];
  for (const p of pages) {
    const r = await get(p, { headers: { accept: 'text/html' } });
    pageStatus.push(`${p} ${r?.status ?? 'ERR'}${r && r.url !== p ? ` -> ${r.url}` : ''}`);
    if (!r?.ok) continue;
    const html = await r.text();
    for (const m of html.matchAll(ATS_IN_HTML)) links.add(m[0].toLowerCase());
    const host = new URL(r.url).host.replace(/^www\./, '');
    for (const m of html.matchAll(/https?:\/\/([\w.-]+)\//g)) { const h = m[1].replace(/^www\./, ''); if (h !== host && !/google|facebook|cloudflare|gstatic|jsdelivr|unpkg|youtube|linkedin|instagram|twitter|x\.com|tiktok|cdn|fonts|schema\.org|w3\.org|apple\.com|play\.google|wix|webflow|hotjar|segment|sentry|intercom|cookie|onetrust|gtm|doubleclick|clarity|amplitude|t\.me|telegram|vimeo|wordpress|gravatar|medium|github|behance|dribbble|tilda|framer|figma|typekit|bing|yandex/i.test(h)) links.add('host:' + h); }
    for (const m of html.matchAll(/href="([^"]*(?:vacanc|career|jobs?\/|position|opening)[^"]*)"/gi)) links.add('href:' + m[1].slice(0, 90));
  }
  if (hits.every((h) => h.jobs <= 0) || process.env.ALL) console.log(`## ${name}\n  api: ${hits.filter((h) => h.jobs !== 0).map((h) => `${h.ats}:${h.slug}(${h.jobs})`).join(' ') || '-'}\n  links: ${[...links].slice(0, 25).join(' ') || '-'}\n  ${samples.join('\n  ')}\n  pages: ${pageStatus.join(' | ')}`);
}));
