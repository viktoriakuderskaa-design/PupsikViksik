import type { RawVacancy } from '../types.ts';
import { collectDou } from './dou.ts';
import { collectDjinni } from './djinni.ts';

// Next: justjoin.it, nofluffjobs.com, pracuj.pl, Telegram channels, career pages sheet,
// Gmail alerts (LinkedIn / Indeed / Glassdoor). LinkedIn is never scraped.
export const sources: Record<string, () => Promise<RawVacancy[]>> = {
  dou: collectDou,
  djinni: collectDjinni,
};
