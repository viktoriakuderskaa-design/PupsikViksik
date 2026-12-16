// Collects sites that block Cloudflare Workers (DOU, JustJoin), company career pages and remote job boards from GitHub Actions and writes them into D1.
// Usage: node --experimental-strip-types scripts/collect-gh.ts [--dry]
// --dry only fetches and prints what it would add (used to check a branch before merging).
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { collectDou } from '../src/sources/dou.ts';
import { collectJustJoin } from '../src/sources/justjoin.ts';
import { collectCareers } from '../src/sources/careers.ts';
import { collectRemote } from '../src/sources/remote.ts';
import { score, agencyFlag, isoDate } from '../src/score.ts';
import type { RawVacancy } from '../src/types.ts';

const dry = process.argv.includes('--dry');
const q = (v: unknown) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const d1 = (args: string[]) => execFileSync('npx', ['wrangler', 'd1', 'execute', 'offer', '--remote', ...args], { encoding: 'utf8' });

const existing = new Set<string>();
// Same role at the same company already on the board from a job site: a career-page copy is skipped.
const sameJob = (title: string, company?: string | null) => `${title.toLowerCase().replace(/\W+/g, ' ').trim()}|${(company ?? '').toLowerCase().trim()}`;
const known = new Set<string>();
if (!dry) {
  const out = JSON.parse(d1(['--json', '--command', "SELECT id FROM vacancies WHERE source IN ('dou','justjoin','careers','remotive','jobicy','himalayas','wwr')"]));
  for (const r of out[0]?.results ?? []) existing.add(r.id);
  const all = JSON.parse(d1(['--json', '--command', "SELECT title, company FROM vacancies WHERE company IS NOT NULL AND collected_at >= datetime('now','-60 day')"]));
  for (const r of all[0]?.results ?? []) known.add(sameJob(r.title, r.company));
}

const sql: string[] = [];
const sources: Record<string, (log: (s: string) => void) => Promise<RawVacancy[]>> = { dou: collectDou, justjoin: collectJustJoin, careers: collectCareers, remote: collectRemote };
for (const [name, run] of Object.entries(sources)) {
  try {
    const found = await run(console.log);
    const note = { via: 'github', dupes: 0, low: 0, excluded: {} as Record<string, number>, lowSample: [] as string[] };
    let added = 0;
    for (const v of found) {
      const s = score(v);
      if (s.excluded) { note.excluded[s.excluded] = (note.excluded[s.excluded] ?? 0) + 1; continue; }
      if (!s.tier) { note.low += 1; if (note.lowSample.length < 12) note.lowSample.push(`${s.score} ${v.title}`); continue; }
      const id = `${v.source}:${v.externalId}`;
      if (existing.has(id) || (v.source !== 'dou' && v.source !== 'justjoin' && known.has(sameJob(v.title, v.company)))) { note.dupes += 1; continue; }
      existing.add(id);
      known.add(sameJob(v.title, v.company));
      added += 1;
      console.log(`+ ${s.tier} ${s.score} ${v.title} · ${v.company ?? ''}`);
      sql.push(`INSERT OR IGNORE INTO vacancies (id, source, url, title, company, location, remote, salary, description, published_at, score, tier, reasons, agency_flag) VALUES (${[
        id, v.source, v.url, v.title, v.company, v.location, v.remote ? 1 : 0, v.salary, v.description, isoDate(v.publishedAt),
        s.score, s.tier, JSON.stringify(s.reasons), agencyFlag(v)].map(q).join(', ')});`);
    }
    console.log(`${name}: found ${found.length}, new ${added}, note ${JSON.stringify(note)}`);
    sql.push(`INSERT INTO runs (source, found, added, note) VALUES (${q(name)}, ${found.length}, ${added}, ${q(JSON.stringify(note))});`);
  } catch (e) {
    console.log(`${name}: ${e}`);
    sql.push(`INSERT INTO runs (source, error) VALUES (${q(name)}, ${q(`${e} (github)`)});`);
  }
}

if (dry) process.exit(0);
writeFileSync('collect-gh.sql', sql.join('\n'));
console.log(d1(['--file', 'collect-gh.sql']));
