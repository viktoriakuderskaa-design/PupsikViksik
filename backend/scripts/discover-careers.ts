// Finds which hiring system (ATS) a company uses, so it can be added to src/sources/companies.ts.
// Tries the public job APIs with a few name guesses and reads the careers page for ATS links.
// Usage: node --experimental-strip-types scripts/discover-careers.ts [name ...]
const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36' };

const CANDIDATES: [string, string[], string[]][] = [
  // [name, slug guesses, careers pages]
  ['BetterMe', ['betterme', 'bettermeapp', 'betterme-1'], ['https://betterme.world/careers', 'https://careers.betterme.world']],
  ['Headway', ['headway', 'headwayapp', 'headway-inc', 'headwayinc'], ['https://makeheadway.com/careers', 'https://headway.inc/careers']],
  ['Genesis', ['genesis', 'gen-tech', 'genesis-technology-partners'], ['https://gen.tech/careers', 'https://www.gen.tech/vacancies']],
  ['OBRIO', ['obrio', 'obrio-genesis'], ['https://obrio.net/careers', 'https://obrio.net/vacancies']],
  ['Universe Group', ['universe', 'universegroup', 'universe-group'], ['https://universegroup.ai/careers', 'https://universe.company/careers']],
  ['Boosters', ['boosters', 'boostersproduct', 'boosters-product'], ['https://boosters.company/careers', 'https://boosters.pro/careers']],
  ['appflame', ['appflame'], ['https://appflame.com/careers', 'https://appflame.com/vacancies']],
  ['AMO', ['amo', 'amoapps', 'amo-apps'], ['https://amo.tech/careers', 'https://amo-apps.com/careers']],
  ['Welltech', ['welltech', 'welltech-1', 'welltechapps'], ['https://welltech.com/careers']],
  ['Applyft', ['applyft'], ['https://applyft.com/careers']],
  ['Galaktica', ['galaktica'], ['https://galaktica.io/careers', 'https://galaktica.io/vacancies']],
  ['Breeze', ['breeze', 'breezeapp', 'breeze-wellbeing', 'breezewellbeing'], ['https://breeze-wellbeing.com/careers', 'https://breeze.care/careers']],
  ['Holy Water', ['holywater', 'holy-water'], ['https://holywater.tech/careers', 'https://holywater.tech/vacancies']],
  ['SKELAR', ['skelar'], ['https://skelar.tech/careers', 'https://skelar.tech/vacancies', 'https://jobs.skelar.tech']],
  ['Kiss My Apps', ['kissmyapps', 'kiss-my-apps'], ['https://kissmyapps.com/careers', 'https://kissmyapps.com/vacancies']],
  ['Clario', ['clario', 'clariotech', 'clario-tech'], ['https://clario.co/careers']],
  ['United Tech', ['unitedtech', 'united-tech'], ['https://unitedtech.ai/careers', 'https://united-tech.com/careers']],
  ['Promova', ['promova'], ['https://promova.com/careers']],
  ['Futurra Group', ['futurra', 'futurragroup', 'futurra-group'], ['https://futurra.group/careers', 'https://futurragroup.com/careers']],
  ['Mindly', ['mindly'], ['https://mindly.com.ua/careers']],
  ['Boosta', ['boosta'], ['https://boosta.co/careers', 'https://boosta.biz/careers']],
  ['MacPaw', ['macpaw'], ['https://macpaw.com/careers']],
  ['Readdle', ['readdle'], ['https://readdle.com/careers']],
  ['Reface', ['reface', 'neocortext'], ['https://reface.ai/careers', 'https://careers.reface.ai']],
  ['Preply', ['preply'], ['https://preply.com/en/careers', 'https://careers.preply.com']],
  ['Grammarly', ['grammarly'], ['https://www.grammarly.com/jobs']],
  ['Booksy', ['booksy', 'booksyinternational', 'booksy-international'], ['https://booksy.com/biz/pl-pl/kariera/aktualne-oferty', 'https://careers.booksy.com']],
  ['Docplanner', ['docplanner', 'docplannergroup', 'docplanner-group'], ['https://docplanner.tech/careers', 'https://www.docplanner.com/careers']],
  ['Brainly', ['brainly'], ['https://careers.brainly.com']],
  ['Nord Security', ['nordsecurity', 'nord-security'], ['https://nordsecurity.com/careers']],
  // iGaming / betting / gamedev and mid-size product companies (UA with EU hubs, Warsaw).
  ['Upstars', ['upstars', 'upstarsgroup'], ['https://upstars.com/careers', 'https://upstars.com/vacancies']],
  ['SOFTSWISS', ['softswiss'], ['https://www.softswiss.com/careers/', 'https://careers.softswiss.com']],
  ['BGaming', ['bgaming'], ['https://bgaming.com/careers']],
  ['RedCore', ['redcore', 'redcorebusiness', 'pinup', 'pin-up'], ['https://redcore.business/careers', 'https://redcore.com/careers']],
  ['Evoplay', ['evoplaygames', 'evoplay'], ['https://evoplay.games/careers/']],
  ['GR8 Tech', ['gr8tech', 'gr8-tech'], ['https://gr8.tech/careers/']],
  ['Sharkscode', ['sharkscode'], ['https://sharkscode.com/careers', 'https://sharkscode.com/vacancies']],
  ['King Group', ['kinggroup', 'king-group'], ['https://kinggroup.tech/careers']],
  ['Favbet Tech', ['favbet', 'favbettech', 'favbet-tech'], ['https://favbet.tech/careers', 'https://favbet.tech/vacancies']],
  ['Slotegrator', ['slotegrator'], ['https://slotegrator.pro/careers/']],
  ['Gamingtec', ['gamingtec'], ['https://gamingtec.com/careers']],
  ['Gamzix', ['gamzix'], ['https://gamzix.com/careers']],
  ['Platipus', ['platipus', 'platipusgaming'], ['https://platipusgaming.com/careers']],
  ['Playson', ['playson'], ['https://playson.com/careers/']],
  ['EvenBet Gaming', ['evenbet', 'evenbetgaming'], ['https://evenbetgaming.com/careers/']],
  ['Patrianna', ['patrianna'], ['https://patrianna.com/careers']],
  ['Uptowin', ['uptowin'], ['https://uptowin.com/careers']],
  ['Dream Play', ['dreamplay', 'dream-play'], ['https://dreamplay.com/careers']],
  ['Diamond Partners', ['diamondpartners', 'diamond-partners'], []],
  ['GameInspire', ['gameinspire'], ['https://gameinspire.com/careers']],
  ['Traffic Devils', ['trafficdevils', 'traffic-devils'], ['https://trafficdevils.net/careers']],
  ['Leogaming', ['leogaming'], []],
  ['Parimatch', ['parimatch', 'parimatchtech'], ['https://pm.tech/careers']],
  ['Netgame', ['netgame', 'netgameent'], []],
  ['Mancala Gaming', ['mancala', 'mancalagaming'], []],
  ['3 Oaks Gaming', ['3oaks', '3oaksgaming'], []],
  ['Hacksaw Gaming', ['hacksawgaming', 'hacksaw'], []],
  ['Gaming Innovation Group', ['gig', 'gamingcorps', 'gaminginnovationgroup'], []],
  ['Huuuge', ['huuuge', 'huuugegames'], ['https://huuugegames.com/careers']],
  ['Ten Square Games', ['tensquaregames'], ['https://tensquaregames.com/careers/']],
  ['STS', ['sts', 'stsbet'], ['https://kariera.sts.pl']],
  ['Betclic', ['betclic', 'betclicgroup'], []],
  ['Superbet', ['superbet'], []],
  ['Nova Digital', ['novadigital', 'nova-digital'], ['https://novadigital.com.ua/careers']],
  ['FRACTAL', ['fractal', 'fractalgroup'], ['https://fractal.org.ua/careers']],
  ['Pearl', ['pearl', 'justanswer'], []],
  ['G5 Games', ['g5games', 'g5'], ['https://www.g5.com/careers']],
  ['Playrix', ['playrix'], []],
  ['Plarium', ['plarium'], []],
  ['Kismet', ['kismet'], []],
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
