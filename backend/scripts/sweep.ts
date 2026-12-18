// One-off manual sweep: all tracked career pages + new candidate companies + remote boards.
// Prints every job that passes her title/place filter, with score, so a human can pick the best.
import { collectCareers } from '../src/sources/careers.ts';
import { companies, type Company } from '../src/sources/companies.ts';
import * as remote from '../src/sources/remote.ts';
import { score } from '../src/score.ts';
import type { RawVacancy } from '../src/types.ts';

const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh) Chrome/131 Safari/537.36', accept: 'application/json' };
const CAND: [string, string[]][] = ([
  'Opera|opera,operasoftware','Bending Spoons|bendingspoons','Lightricks|lightricks','VSCO|vsco','Moises|moises,moisesai','Muse Group|musegroup,ultimateguitar',
  'Flowkey|flowkey','JoyTunes Simply|joytunes,hellosimply,simply','Skillshare|skillshare','Brilliant|brilliant,brilliantorg','Quizlet|quizlet','Photomath|photomath',
  'Chess.com|chess,chesscom','Grindr|grindr','Feeld|feeld','Pinterest|pinterest','Reddit|reddit','Discord|discord','Life360|life360','Fever|fever,feverup',
  'DICE|dice,dicefm','Getir|getir','Delivery Hero|deliveryhero','Just Eat Takeaway|justeattakeaway','Zalando|zalando','Treatwell|treatwell','Fresha|fresha',
  'Natural Cycles|naturalcycles','Elvie|elvie','Curve|curve,imaginecurve','Vivid Money|vivid,vividmoney','Trade Republic|traderepublic','Scalable Capital|scalablecapital',
  'bunq|bunq','Lunar|lunar,lunarway','Zilch|zilch','Satispay|satispay','Freetrade|freetrade','eToro|etoro','Paysafe|paysafe','ZEN.com|zen,zencom',
  'Hostelworld|hostelworld','Skyscanner|skyscanner','Kiwi.com|kiwicom,kiwi','Airalo|airalo','Holafly|holafly','Hopper|hopper',
  'HeyGen|heygen','Pika|pika','Krea|krea','Suno|suno','Speechify|speechify','Otter|otter,otterai','Granola|granola','Replit|replit','StackBlitz|stackblitz',
  'Figma|figma','Framer|framer','Webflow|webflow','Squarespace|squarespace','Wix|wix','Tome|tome','Playtika|playtika','Plarium|plarium','Moon Active|moonactive',
  'Rovio|rovio','Supercell|supercell','Miniclip|miniclip','Kolibri Games|kolibrigames','Praktika|praktika,praktikaai','Talkpal|talkpal','ELSA|elsa,elsaspeak',
  'Gymshark|gymshark','Peloton|peloton','Ladder|ladder,joinladder','Zwift|zwift','Fastic|fastic','Cronometer|cronometer','Wysa|wysa','Mindler|mindler',
  'Meditopia|meditopia','Balance|balance,balanceapp','Finch|finch,finchcare','Taimi|taimi','Inner Circle|innercircle','Peanut|peanut','Storytel|storytel',
  'BookBeat|bookbeat','Scribd|scribd','Wattpad|wattpad','Inkitt|inkitt','BandLab|bandlab','Splice|splice','Endel|endel','Prequel|prequel','Doist|doist',
  'Readwise|readwise','Raycast|raycast','Browser Company|thebrowsercompany,browsercompany','Brave|brave','Mozilla|mozilla','DuckDuckGo|duckduckgo','1Password|1password,agilebits',
  'Dashlane|dashlane','ExpressVPN|expressvpn,kape','Gen Digital|gen,gendigital','Shazam|shazam','Tinder|tinder','Match Group|matchgroup','Badoo|badoo',
  'Babylon|babylon','Ottonova|ottonova','Vinted Go|vintedgo','Bolt Food|boltfood','Uber|uber','FREENOW|freenow','Flix|flix,flixbus','BlaBlaCar|blablacar',
  'Yazio2|yazioapp','Lingvist|lingvist','Mindvalley|mindvalley','Sleep Cycle|sleepcycle','Tiimo|tiimo','Planner 5D|planner5d','Replika|replika,luka',
  'Wombo|wombo','Remini|remini','Picnic|picnic','Too Good|tgtg','Mews|mews','Revolut2|revolutltd','Payhawk|payhawk','Tidio|tidio','LiveChat|livechat,text',
  'Infermedica|infermedica','Nomad|nomad','Ramp|ramp','Mobilunity|mobilunity','Ajax Systems|ajaxsystems2','Restream|restreamio','Petcube|petcubeinc',
  'Grammarly|grammarly-inc','Jiji|jiji','Uklon|uklonapp','Liki24|liki24com','Avrio|avrio','Lifestack|lifestack','Clear|clearco','Oura|oura,ouraring',
  'Whoop|whoop','Withings|withings','Huel|huel','Mindbody|mindbody','ClassPass|classpass','Urban Sports Club|urbansportsclub','Fitness Park|fitnesspark',
  'Superside|superside','Sorare|sorare2','Voodoo2|voodoo-apps','Azur Games|azurgames','Easybrain|easybrain','Playrix|playrix','Belka|belkagames',
  'Pixonic|pixonic','Nexters|nexters','Gismart2|gismartapps','AppQuantum|appquantum','Unico Studio|unicostudio','Amanotes|amanotes','Lessmore|lessmore',
  'Hypercell|hypercell','Bumble2|bumbleinc','Hims2|forhims','Spotify2|spotifyjobs','Canva2|canvaapp',
] as string[]).map((s) => { const [n, sl] = s.split('|'); return [n, sl.split(',')] as [string, string[]]; });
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
rows.push(...await collectCareers(console.log, found));
for (const fn of [] as string[]) if (0) for (const fn2 of ['x', 'collectRemoteBoards']) if (typeof (remote as any)[fn] === 'function') rows.push(...await (remote as any)[fn](console.log).catch(() => []));
console.log('=====SWEEP=====');
for (const v of rows) {
  const s = score(v);
  console.log(JSON.stringify({ sc: s.score, t: s.tier, ex: s.excluded ?? '', title: v.title, co: v.company, loc: v.location, pub: (v.publishedAt ?? '').slice(0, 10), url: v.url, src: v.source, yrs: (v.description ?? '').match(/[^.]{0,90}\b(years?|рок\w*)\b[^.]{0,60}/gi)?.slice(0, 3), where: (v.description ?? '').match(/[^.]{0,60}\b(remote|hybrid|office|warsaw|europe)\b[^.]{0,60}/gi)?.slice(0, 2) }));
}
console.log('=====END=====');
