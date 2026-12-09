import type { Env } from './types.ts';
import { sources } from './sources/index.ts';
import { score, agencyFlag } from './score.ts';
import { sendTelegram, digest } from './telegram.ts';

async function collect(env: Env) {
  let added = 0;
  for (const [name, run] of Object.entries(sources)) {
    try {
      const found = await run();
      let n = 0;
      for (const v of found) {
        const s = score(v);
        if (s.excluded || !s.tier) continue;
        const r = await env.DB.prepare(
          `INSERT OR IGNORE INTO vacancies (id, source, url, title, company, location, remote, salary, description, published_at, score, tier, reasons, agency_flag)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)`,
        ).bind(`${v.source}:${v.externalId}`, v.source, v.url, v.title, v.company ?? null, v.location ?? null,
          v.remote ? 1 : 0, v.salary ?? null, v.description ?? null, v.publishedAt ?? null,
          s.score, s.tier, JSON.stringify(s.reasons), agencyFlag(v)).run();
        n += r.meta.changes ?? 0;
      }
      added += n;
      await env.DB.prepare('INSERT INTO runs (source, found, added) VALUES (?, ?, ?)').bind(name, found.length, n).run();
    } catch (e) {
      await env.DB.prepare('INSERT INTO runs (source, error) VALUES (?, ?)').bind(name, String(e)).run();
    }
  }
  return added;
}

async function morningDigest(env: Env) {
  const { results } = await env.DB.prepare(
    `SELECT title, company, url, score, tier FROM vacancies
     WHERE collected_at >= datetime('now', '-1 day') AND status = 'new' ORDER BY score DESC LIMIT 15`,
  ).all<{ title: string; company: string | null; url: string; score: number; tier: string }>();
  await sendTelegram(env, digest(results));
}

async function weeklySummary(env: Env) {
  const row = await env.DB.prepare(
    `SELECT
       (SELECT count(*) FROM vacancies WHERE collected_at >= datetime('now','-7 day')) AS found,
       (SELECT count(*) FROM applications WHERE applied_at >= datetime('now','-7 day')) AS applied,
       (SELECT count(*) FROM vacancies WHERE status IN ('recruiter','tech')) AS interviews,
       (SELECT count(*) FROM networking WHERE sent_on >= date('now','-7 day')) AS network`,
  ).first<{ found: number; applied: number; interviews: number; network: number }>();
  if (!row) return;
  await sendTelegram(env, `<b>Тиждень</b>\nЗнайдено: ${row.found}\nПодано: ${row.applied}\nСпівбесіди в процесі: ${row.interviews}\nНетворкінг: ${row.network}`);
}

export default {
  async scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    if (event.cron === '0 17 * * SUN') return ctx.waitUntil(weeklySummary(env));
    ctx.waitUntil(collect(env).then(() => morningDigest(env)));
  },

  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    // The cabinet lives on Pages behind Cloudflare Access; this API is meant to be protected the same way.
    if (url.pathname === '/api/vacancies') {
      const { results } = await env.DB.prepare(
        `SELECT * FROM vacancies WHERE status != 'hidden' ORDER BY score DESC, collected_at DESC LIMIT 200`,
      ).all();
      return Response.json(results);
    }
    if (url.pathname === '/telegram' && req.method === 'POST') {
      if (req.headers.get('x-telegram-bot-api-secret-token') !== env.TELEGRAM_WEBHOOK_SECRET) return new Response('forbidden', { status: 403 });
      // Commands (/today, /week) come next.
      return new Response('ok');
    }
    return new Response('not found', { status: 404 });
  },
};
