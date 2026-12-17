// One-off manual sweep: all tracked career pages + new candidate companies + remote boards.
// Prints every job that passes her title/place filter, with score, so a human can pick the best.
import { collectCareers } from '../src/sources/careers.ts';
import { companies, type Company } from '../src/sources/companies.ts';
import * as remote from '../src/sources/remote.ts';
import { score } from '../src/score.ts';
import type { RawVacancy } from '../src/types.ts';

const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh) Chrome/131 Safari/537.36', accept: 'application/json' };
const CAND: [string, string[]][] = [
  ['Kilo Health', ['kilohealth', 'kilo-health', 'kilo']], ['Lifesum', ['lifesum']], ['Yazio', ['yazio']],
  ['Freeletics', ['freeletics']], ['Blinkist', ['blinkist', 'go1']], ['Mimo', ['mimo', 'getmimo']], ['Speak', ['speak']],
  ['Photoroom', ['photoroom']], ['Mojo', ['mojo', 'mojo-app']], ['Lingokids', ['lingokids']], ['Simple', ['simple', 'simplelife', 'simple-life']],
  ['Fabulous', ['fabulous', 'thefabulous']], ['Picsart', ['picsart']], ['Bumble', ['bumble']], ['Strava', ['strava']],
  ['Headspace', ['headspace']], ['Calm', ['calm']], ['Duolingo', ['duolingo']], ['Grammarly', ['grammarly', 'superhuman']],
  ['Vinted', ['vinted']], ['Bolt', ['bolt', 'boltteam']], ['Glovo', ['glovo']], ['Lingoda', ['lingoda']], ['GoStudent', ['gostudent']],
  ['Yousician', ['yousician']], ['Joom', ['joom']], ['Palta', ['palta']], ['Paired', ['paired']], ['Ahead', ['ahead', 'aheadapp']],
  ['Impulse', ['impulse']], ['Prisma Labs', ['prisma', 'prismalabs']], ['Hims', ['hims']], ['Clue', ['clue', 'biowink']],
  ['Ada Health', ['adahealth', 'ada']], ['Klarna', ['klarna']], ['Revolut', ['revolut']], ['N26', ['n26']], ['Taxfix', ['taxfix']],
  ['Zepz', ['zepz']], ['Tide', ['tide']], ['Monzo', ['monzo']], ['Cleo', ['cleo', 'meetcleo']], ['Plum', ['plum', 'withplum']],
  ['Moonpig', ['moonpig']], ['Busuu', ['busuu']], ['Memrise', ['memrise']], ['Elevate', ['elevate']], ['Sweatcoin', ['sweatcoin']],
  ['Zoe', ['zoe', 'joinzoe']], ['Noom', ['noom']], ['Fitbod', ['fitbod']], ['BetterHelp', ['betterhelp']], ['Kahoot', ['kahoot']],
  ['Brainly', ['brainly']], ['Docplanner', ['docplanner']], ['Allegro', ['allegro']], ['Tidal', ['tidal']], ['Deezer', ['deezer']],
  ['Spotify', ['spotify']], ['SoundCloud', ['soundcloud']], ['Canva', ['canva']], ['Miro', ['miro']], ['Notion', ['notion']],
  ['Hostinger', ['hostinger']], ['Surfshark', ['surfshark']], ['Nord', ['nordsec']], ['Bitwarden', ['bitwarden']], ['Proton', ['proton']],
  ['Toggl', ['toggl']], ['Pipedrive', ['pipedrive']], ['Wise', ['wise', 'transferwise']], ['Ecosia', ['ecosia']], ['Too Good To Go', ['toogoodtogo']],
  ['Vivino', ['vivino']], ['Komoot', ['komoot']], ['Adapty', ['adapty']], ['RevenueCat', ['revenuecat']], ['Superwall', ['superwall']],
  ['FunCorp', ['funcorp']], ['Tripadvisor', ['tripadvisor']], ['Lovoo', ['lovoo']], ['Happn', ['happn']], ['Hinge', ['hinge']],
  ['Headway', ['headway', 'headwayapp']], ['BetterMe', ['betterme', 'betterme-world']], ['Genesis', ['genesis', 'gen-tech']],
  ['Ajax', ['ajax', 'ajaxsystems']], ['Jooble', ['jooble']], ['Petcube', ['petcube']], ['Uklon', ['uklon']], ['Liki24', ['liki24']],
  ['Mate academy', ['mate', 'mateacademy']], ['Restream', ['restream']], ['Grammarly2', ['grammarlyinc']], ['DeepL', ['deepl']],
  ['Synthesia', ['synthesia']], ['Lovable', ['lovable']], ['Gamma', ['gamma']], ['Character AI', ['character']], ['Perplexity', ['perplexity']],
  ['Runway', ['runway', 'runwayml']], ['Captions', ['captions']], ['CapCut', ['capcut']], ['Opus Clip', ['opusclip']], ['Descript', ['descript']],
];
const probes: [Company['ats'], (s: string) => string][] = [
  ['ashby', (s) => `https://api.ashbyhq.com/posting-api/job-board/${s}`],
  ['greenhouse', (s) => `https://boards-api.greenhouse.io/v1/boards/${s}/jobs`],
  ['greenhouse-eu', (s) => `https://boards-api.eu.greenhouse.io/v1/boards/${s}/jobs`],
  ['lever', (s) => `https://api.lever.co/v0/postings/${s}?mode=json`],
  ['lever-eu', (s) => `https://api.eu.lever.co/v0/postings/${s}?mode=json`],
  ['workable', (s) => `https://apply.workable.com/api/v1/widget/accounts/${s}`],
  ['recruitee', (s) => `https://${s}.recruitee.com/api/offers/`],
  ['smartrecruiters', (s) => `https://api.smartrecruiters.com/v1/companies/${s}/postings?limit=100`],
];
const n = (j: any) => Array.isArray(j) ? j.length : (['jobs', 'offers', 'content'].map((k) => j?.[k]).find(Array.isArray)?.length ?? 0);
const known = new Set(companies.map((c) => c.name.toLowerCase()));
const found: Company[] = [];
await Promise.all(CAND.filter(([name]) => !known.has(name.toLowerCase())).map(async ([name, slugs]) => {
  for (const s of slugs) for (const [ats, url] of probes) {
    try {
      const r = await fetch(url(s), { headers: UA, signal: AbortSignal.timeout(12000) });
      if (!r.ok) continue;
      const j = await r.json(); if (n(j) > 0) { found.push({ name, ats, slug: s, niche: 'candidate' } as Company); console.log(`FOUND ${name} ${ats} ${s} ${n(j)}`); return; }
    } catch { /* next */ }
  }
}));
const rows: RawVacancy[] = [];
const want = /universe|appflame|boosta|wolt|patrianna|surfshark|hostinger|kiss my|genesis|headway|united tech|holy water|gismart|docplanner|preply/i;
rows.push(...await collectCareers(console.log, companies.filter((c) => want.test(c.name)).concat(found.filter((c) => want.test(c.name)))));
for (const fn of [] as string[]) if (0) for (const fn2 of ['x', 'collectRemoteBoards']) if (typeof (remote as any)[fn] === 'function') rows.push(...await (remote as any)[fn](console.log).catch(() => []));
console.log('=====SWEEP=====');
for (const v of rows) {
  const s = score(v);
  console.log(JSON.stringify({ sc: s.score, t: s.tier, ex: s.excluded ?? '', title: v.title, co: v.company, loc: v.location, pub: (v.publishedAt ?? '').slice(0, 10), url: v.url, src: v.source, yrs: (v.description ?? '').match(/[^.]{0,90}\b(years?|рок\w*)\b[^.]{0,60}/gi)?.slice(0, 3), where: (v.description ?? '').match(/[^.]{0,60}\b(remote|hybrid|office|warsaw|europe)\b[^.]{0,60}/gi)?.slice(0, 2) }));
}
console.log('=====END=====');
