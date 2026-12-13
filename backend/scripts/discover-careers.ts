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
  // Extra B2C subscription / Warsaw / remote-Europe product companies.
  ['Flo Health', ['flohealth', 'flo-health', 'flo'], ['https://flo.health/careers']],
  ['Palta', ['palta'], ['https://palta.com/careers']],
  ['Simple (Simple Life)', ['simple', 'simpleapp', 'simple-life'], ['https://simple.life/careers']],
  ['Lingokids', ['lingokids'], ['https://lingokids.com/careers']],
  ['Busuu', ['busuu'], ['https://www.busuu.com/en/careers']],
  ['Babbel', ['babbel'], ['https://jobs.babbel.com']],
  ['Blinkist', ['blinkist', 'goodhabitz', 'blinkist-go1'], ['https://www.blinkist.com/en/careers']],
  ['Mimo', ['mimo', 'getmimo'], ['https://getmimo.com/careers']],
  ['Bolt', ['bolt', 'boltteam'], ['https://bolt.eu/en/careers/positions/']],
  ['Wolt', ['wolt'], ['https://careers.wolt.com']],
  ['Revolut', ['revolut'], ['https://www.revolut.com/careers/']],
  ['Kiwi.com', ['kiwicom', 'kiwi'], ['https://jobs.kiwi.com']],
  ['Vinted', ['vinted'], ['https://careers.vinted.com']],
  ['Picsart', ['picsart'], ['https://picsart.com/careers']],
  ['Fabulous', ['fabulous', 'thefabulous'], ['https://www.thefabulous.co/careers']],
  ['Mate academy', ['mateacademy', 'mate-academy'], ['https://mate.academy/careers']],
  ['Uklon', ['uklon'], ['https://uklon.com.ua/careers']],
  ['Fintech Farm', ['fintechfarm', 'fintech-farm'], ['https://fintech-farm.com/careers']],
  ['Jooble', ['jooble'], ['https://jooble.org/careers']],
  ['Ajax Systems', ['ajax', 'ajaxsystems'], ['https://ajax.systems/careers']],
  ['Playtika', ['playtika'], ['https://www.playtika.com/careers']],
  ['Plarium', ['plarium'], ['https://company.plarium.com/en/careers']],
  ['Zen.com', ['zen', 'zencom', 'zen-com'], ['https://www.zen.com/careers']],
  ['Ramp Network', ['rampnetwork', 'ramp-network'], ['https://ramp.network/careers']],
  ['InPost', ['inpost'], ['https://inpost.pl/kariera']],
  ['Allegro', ['allegro'], ['https://jobs.allegro.eu']],
  ['Taxfix', ['taxfix'], ['https://taxfix.de/en/careers']],
  ['Speechify', ['speechify'], ['https://speechify.com/careers']],
  ['Superhuman', ['superhuman'], ['https://superhuman.com/careers']],
  ['Hims', ['hims'], []],
  ['Bumble', ['bumble'], ['https://bumble.com/en/careers']],
  ['Duolingo', ['duolingo'], ['https://careers.duolingo.com']],
  ['Headspace', ['headspace'], []],
  ['Calm', ['calm'], []],
  ['Lightricks', ['lightricks'], []],
  ['Tiimo', ['tiimo'], []],
  ['Glovo', ['glovo'], ['https://jobs.glovoapp.com']],
  ['Tooday', ['tooday'], []],
  ['Pipedrive', ['pipedrive'], []],
  ['Liki24', ['liki24'], ['https://liki24.com/careers']],
  ['Hypersonic', ['hypersonic'], []],
  ['Elai', ['elai'], []],
  ['Respeecher', ['respeecher'], []],
  ['TemplateMonster', ['templatemonster'], []],
  ['Weblium', ['weblium'], []],
  ['Gen.Tech', ['gentech'], []],
  ['Zeely', ['zeely'], ['https://zeely.app/careers']],
  ['Moonly', ['moonly'], []],
  ['Lovoo', ['lovoo'], []],
  ['Mojo', ['mojo', 'mojoapp'], []],
  ['Lifesum', ['lifesum'], ['https://lifesum.com/careers']],
  ['Yazio', ['yazio'], ['https://www.yazio.com/en/jobs']],
  ['Freeletics', ['freeletics'], ['https://www.freeletics.com/en/corporate/jobs/']],
  ['Lingoda', ['lingoda'], []],
  ['Brainly', ['brainly'], []],
  ['Tidio', ['tidio'], ['https://www.tidio.com/careers/']],
  ['Livespace', ['livespace'], []],
  ['Packhelp', ['packhelp'], []],
  ['Booksy', ['booksy'], []],
  ['ElevenLabs', ['elevenlabs'], ['https://elevenlabs.io/careers']],
  ['Synthesia', ['synthesia'], []],
  ['Huuuge', ['huuuge', 'huuugegames'], ['https://huuugegames.com/careers']],
  ['Ten Square Games', ['tensquaregames'], []],
  ['CD Projekt', ['cdprojekt', 'cdprojektred'], []],
  ['Netguru', ['netguru'], []],
];

type Hit = { ats: string; slug: string; jobs: number };
const get = async (url: string, init?: RequestInit) => {
  try {
    const r = await fetch(url, { ...init, headers: { ...UA, accept: 'application/json', ...(init?.headers ?? {}) }, signal: AbortSignal.timeout(15000), redirect: 'follow' });
    return r;
  } catch { return null; }
};
const count = (j: any): number => {
  if (Array.isArray(j)) return j.length;
  for (const k of ['jobs', 'offers', 'content', 'results', 'postings', 'data']) if (Array.isArray(j?.[k])) return j[k].length;
  return -1;
};

const PROBES: [string, (s: string) => [string, RequestInit?]][] = [
  ['greenhouse', (s) => [`https://boards-api.greenhouse.io/v1/boards/${s}/jobs`]],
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
  await Promise.all(slugs.flatMap((slug) => PROBES.map(async ([ats, mk]) => {
    const [url, init] = mk(slug);
    const r = await get(url, init);
    if (!r || !r.ok) return;
    const body = await r.text();
    let n = -1;
    try { n = count(JSON.parse(body)); } catch { n = (body.match(/<item>|<position>/g) ?? []).length; if (!/<item>|<position>|<rss|workzag/i.test(body)) return; }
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
  }
  console.log(`## ${name}\n  api: ${hits.map((h) => `${h.ats}:${h.slug}(${h.jobs})`).join(' ') || '-'}\n  links: ${[...links].slice(0, 8).join(' ') || '-'}\n  pages: ${pageStatus.join(' | ')}`);
}));
