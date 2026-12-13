import type { RawVacancy } from '../types.ts';
import { collectDjinni } from './djinni.ts';
import { collectNoFluff } from './nofluff.ts';
import { collectPracuj } from './pracuj.ts';

// DOU and JustJoin block Cloudflare Workers: they are collected from GitHub Actions
// (scripts/collect-gh.ts, workflow collect.yml).
// Next: Telegram channels, career pages sheet,
// Gmail alerts (LinkedIn / Indeed / Glassdoor). LinkedIn is never scraped.
export const sources: Record<string, () => Promise<RawVacancy[]>> = {
  djinni: collectDjinni,
  nofluff: collectNoFluff,
  pracuj: collectPracuj,
};
