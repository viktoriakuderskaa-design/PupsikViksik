// Companies whose own career pages are read every morning.
// Found with scripts/discover-careers.ts (checks which hiring system a company uses).
// To add one: run the finder for it, then add a line here. `niche` goes into the text the scorer reads.
export type Ats = 'greenhouse' | 'greenhouse-eu' | 'ashby' | 'lever' | 'lever-eu' | 'workable' | 'smartrecruiters'
  | 'recruitee' | 'breezy' | 'teamtailor' | 'dou' | 'html';

export interface Company {
  name: string;
  ats: Ats;
  slug: string;
  niche?: string;
  /** html only: the careers page and the pattern of links to single jobs on it. */
  page?: string;
  link?: RegExp;
}

export const companies: Company[] = [
  // From her target-companies sheet.
  { name: 'BetterMe', ats: 'breezy', slug: 'betterme', niche: 'B2C health and fitness app, subscription, web2app' },
  { name: 'Headway', ats: 'teamtailor', slug: 'headway', niche: 'B2C EdTech app, subscription' },
  { name: 'Genesis', ats: 'breezy', slug: 'gen-tech', niche: 'B2C apps, subscription, web2app' },
  { name: 'OBRIO', ats: 'ashby', slug: 'obrio', niche: 'B2C app, subscription' },
  { name: 'Universe Group', ats: 'ashby', slug: 'universe', niche: 'B2C mobile apps, subscription' },
  { name: 'Boosters', ats: 'ashby', slug: 'boosters', niche: 'B2C EdTech and AI apps, subscription' },
  { name: 'appflame', ats: 'greenhouse', slug: 'appflame', niche: 'B2C dating apps, subscription' },
  { name: 'AMO', ats: 'lever-eu', slug: 'amo', niche: 'B2C health and fitness apps, subscription, web2app' },
  { name: 'Welltech', ats: 'ashby', slug: 'welltech', niche: 'B2C health and fitness apps, subscription' },
  { name: 'Applyft', ats: 'workable', slug: 'applyft', niche: 'B2C mobile apps, subscription' },
  { name: 'Galaktica', ats: 'html', slug: 'galaktica', page: 'https://www.galaktica.io/en/careers', link: /\/career\/[\w-]+/, niche: 'B2C apps, web2app' },
  { name: 'Holy Water', ats: 'ashby', slug: 'holywater', niche: 'B2C apps, subscription' },
  { name: 'SKELAR', ats: 'ashby', slug: 'skelar', niche: 'B2C apps, subscription' },
  { name: 'Kiss My Apps', ats: 'ashby', slug: 'kissmyapps', niche: 'B2C mobile apps, subscription' },
  { name: 'Clario', ats: 'recruitee', slug: 'clario', niche: 'B2C security app, subscription' },
  { name: 'United Tech', ats: 'dou', slug: 'united-tech', niche: 'B2C social apps, web2app' },
  { name: 'Promova', ats: 'dou', slug: 'promova', niche: 'B2C EdTech app, subscription' },
  { name: 'Futurra Group', ats: 'dou', slug: 'futurra-group', niche: 'B2C EdTech and AI apps' },
  { name: 'Mindly', ats: 'ashby', slug: 'mindly', niche: 'B2C mental health marketplace' },
  { name: 'Boosta', ats: 'greenhouse', slug: 'boosta', niche: 'B2C digital products' },
  { name: 'Readdle', ats: 'html', slug: 'readdle', page: 'https://readdle.com/careers', link: /\/careers\/\d+/, niche: 'B2C productivity apps, subscription' },
  { name: 'Reface', ats: 'breezy', slug: 'reface', niche: 'B2C AI app, subscription' },
  { name: 'Preply', ats: 'ashby', slug: 'preply', niche: 'B2C EdTech marketplace' },
  { name: 'Booksy', ats: 'html', slug: 'booksy', page: 'https://careers.booksy.com/', link: /\/jobs\/[\w-]+\.\d+/, niche: 'booking app' },
  { name: 'Docplanner', ats: 'ashby', slug: 'docplanner', niche: 'healthtech' },
  { name: 'Brainly', ats: 'ashby', slug: 'brainly', niche: 'B2C EdTech, subscription' },
  // iGaming, betting, gamedev (she is open to PMM/Growth there; CRM/VIP roles are hidden by the scorer).
  { name: 'Upstars', ats: 'dou', slug: 'upstars', niche: 'iGaming' },
  { name: 'SOFTSWISS', ats: 'teamtailor', slug: 'softswiss', niche: 'iGaming' },
  { name: 'Evoplay', ats: 'greenhouse', slug: 'evoplaygames', niche: 'iGaming, games' },
  { name: 'GR8 Tech', ats: 'ashby', slug: 'gr8-tech', niche: 'iGaming' },
  { name: 'Patrianna', ats: 'ashby', slug: 'patrianna', niche: 'social casino, mobile gaming' },
  { name: 'Playson', ats: 'ashby', slug: 'playson', niche: 'iGaming, games' },
  { name: 'Slotegrator', ats: 'smartrecruiters', slug: 'slotegrator', niche: 'iGaming' },
  { name: 'Sharkscode', ats: 'html', slug: 'sharkscode', page: 'https://sharkscode.com/en/careers/', link: /\/careers\/[\w-]+-\d+\/?/, niche: 'iGaming' },
  { name: 'Platipus', ats: 'html', slug: 'platipus', page: 'https://platipusgaming.com/careers', link: /\/careers\/(?!apply\b)[\w-]+/, niche: 'iGaming, games' },
  { name: 'Gamingtec', ats: 'html', slug: 'gamingtec', page: 'https://gamingtec.com/careers', link: /\/careers\/[\w%-]+/, niche: 'iGaming' },
  { name: 'EvenBet Gaming', ats: 'html', slug: 'evenbet', page: 'https://evenbeter.com/careers/', link: /\/vacancies\/[\w-]+\/?/, niche: 'iGaming' },
  { name: 'Huuuge', ats: 'recruitee', slug: 'huuuge', niche: 'mobile games, social casino' },
  { name: 'Pearl', ats: 'greenhouse', slug: 'justanswer', niche: 'B2C AI expert answers, subscription' },
  // International (approved 2026-12-13): offices in Warsaw/Poland or Europe with remote hiring.
  { name: 'Gismart', ats: 'ashby', slug: 'gismart', niche: 'B2C mobile apps, subscription' },
  { name: 'Zeely', ats: 'ashby', slug: 'zeely', niche: 'B2C AI app, subscription' },
  { name: 'Novakid', ats: 'recruitee', slug: 'novakidschool', niche: 'B2C EdTech, subscription' },
  { name: 'LABA', ats: 'workable', slug: 'laba', niche: 'B2C EdTech' },
  { name: 'Flo Health', ats: 'greenhouse', slug: 'flohealth', niche: 'B2C health app, subscription' },
  { name: 'Busuu', ats: 'teamtailor', slug: 'busuu', niche: 'B2C EdTech app, subscription' },
  { name: 'Babbel', ats: 'ashby', slug: 'babbel', niche: 'B2C EdTech app, subscription' },
  { name: 'ElevenLabs', ats: 'ashby', slug: 'elevenlabs', niche: 'AI voice app, subscription' },
  { name: 'GetYourGuide', ats: 'ashby', slug: 'getyourguide', niche: 'B2C travel marketplace' },
  { name: 'Bitpanda', ats: 'greenhouse', slug: 'bitpanda', niche: 'B2C investing app' },
  { name: 'OLX', ats: 'lever-eu', slug: 'olx', niche: 'B2C marketplace' },
  { name: 'InPost', ats: 'smartrecruiters', slug: 'inpost', niche: 'B2C delivery app' },
  { name: 'Wolt', ats: 'greenhouse', slug: 'wolt', niche: 'B2C delivery app' },
  { name: 'CD Projekt', ats: 'smartrecruiters', slug: 'cdprojektred', niche: 'games' },
  { name: 'Ten Square Games', ats: 'html', slug: 'tensquaregames', page: 'https://career.tensquaregames.com/', link: /\/o\/[\w-]+/, niche: 'mobile games' },
  { name: 'Omni Calculator', ats: 'smartrecruiters', slug: 'omnicalculator', niche: 'B2C web product' },
];
