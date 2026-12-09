import type { RawVacancy } from '../types.ts';
import { collectDou } from './dou.ts';
import { collectDjinni } from './djinni.ts';
import { collectJustJoin } from './justjoin.ts';
import { collectNoFluff } from './nofluff.ts';
import { collectPracuj } from './pracuj.ts';

// Next: Telegram channels, career pages sheet,
// Gmail alerts (LinkedIn / Indeed / Glassdoor). LinkedIn is never scraped.
export const sources: Record<string, () => Promise<RawVacancy[]>> = {
  dou: collectDou,
  djinni: collectDjinni,
  justjoin: collectJustJoin,
  nofluff: collectNoFluff,
  pracuj: collectPracuj,
};
