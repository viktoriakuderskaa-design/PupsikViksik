import type { Env } from './types.ts';
import { sources } from './sources/index.ts';
import { UA } from './sources/walk.ts';
import { score, agencyFlag, isoDate, companyFromTitle } from './score.ts';
import { sendTelegram, digest } from './telegram.ts';
import { isAuthed, login, logout } from './auth.ts';
import { handleApi, tailorDrafts } from './api.ts';
import rawAppHtml from './app.html';
import { netto } from './netto.ts';
import { formAnswer } from './answers.ts';

// One tax formula for tests and the page: the page gets the function's source
// (__name: wrangler's esbuild wraps inner functions with it).
const appHtml = rawAppHtml.replace('/*NETTO*/', () => `const __name = (f) => f; const netto = ${netto.toString()}; const formAnswer = ${formAnswer.toString()};`); // function replacer: the code contains "$&"
import loginHtml from './login.html';

const html = (body: string) => new Response(body, {
  headers: {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store',
    'x-frame-options': 'DENY',
    'referrer-policy': 'no-referrer',
  },
});

async function collect(env: Env) {
  let added = 0;
  for (const [name, run] of Object.entries(sources)) {
    try {
      const found = await run();
      let n = 0;
      // Where the found vacancies went, so a run with 0 new can be explained.
      const note = { dupes: 0, low: 0, excluded: {} as Record<string, number>, lowSample: [] as string[] };
      for (const v of found) {
        const s = score(v);
        if (s.excluded) { note.excluded[s.excluded] = (note.excluded[s.excluded] ?? 0) + 1; continue; }
        if (!s.tier) { note.low += 1; if (note.lowSample.length < 12) note.lowSample.push(`${s.score} ${v.title}`); continue; }
        const r = await env.DB.prepare(
          `INSERT OR IGNORE INTO vacancies (id, source, url, title, company, location, remote, salary, description, published_at, score, tier, reasons, agency_flag)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14)`,
        ).bind(`${v.source}:${v.externalId}`, v.source, v.url, v.title, v.company ?? null, v.location ?? null,
          v.remote ? 1 : 0, v.salary ?? null, v.description ?? null, isoDate(v.publishedAt),
          s.score, s.tier, JSON.stringify(s.reasons), agencyFlag(v)).run();
        if (r.meta.changes) {
          n += 1;
          // New vacancy: prepare CVs tailored to it right away (keeps nothing she edited).
          await tailorDrafts(env, `${v.source}:${v.externalId}`, { title: v.title, description: v.description ?? null }, false)
            .catch(() => undefined);
        } else note.dupes += 1;
      }
      added += n;
      await env.DB.prepare('INSERT INTO runs (source, found, added, note) VALUES (?, ?, ?, ?)').bind(name, found.length, n, JSON.stringify(note)).run();
    } catch (e) {
      await env.DB.prepare('INSERT INTO runs (source, error) VALUES (?, ?)').bind(name, String(e)).run();
    }
  }
  await rescore(env).catch(() => undefined);
  await fillCompanies(env).catch(() => undefined);
  return added;
}

/** Refresh score and tier of vacancies she has not touched yet. Hides nothing she was shown, except
 *  traffic-buying jobs (User Acquisition, media buying): she asked never to see those (16.12). */
async function rescore(env: Env) {
  const { results } = await env.DB.prepare(
    `SELECT id, source, url, title, company, location, remote, salary, description FROM vacancies WHERE status = 'new'`,
  ).all<{ id: string; source: string; url: string; title: string; company: string | null; location: string | null; remote: number; salary: string | null; description: string | null }>();
  const stmts = [];
  for (const r of results) {
    const s = score({ source: r.source, externalId: r.id, url: r.url, title: r.title, company: r.company ?? undefined,
      location: r.location ?? undefined, remote: !!r.remote, salary: r.salary ?? undefined, description: r.description ?? undefined });
    if (s.excluded?.startsWith('закупівля трафіку')) {
      stmts.push(env.DB.prepare("UPDATE vacancies SET status = 'hidden' WHERE id = ? AND status = 'new'").bind(r.id));
      continue;
    }
    if (s.excluded || !s.tier) continue;
    stmts.push(env.DB.prepare('UPDATE vacancies SET score = ?, tier = ?, reasons = ? WHERE id = ?')
      .bind(s.score, s.tier, JSON.stringify(s.reasons), r.id));
  }
  if (stmts.length) await env.DB.batch(stmts);
}

/** Djinni RSS has no company: read it from the job page title ("Role at Company – Djinni"). A few per run,
 *  Tier A untouched vacancies first, so the ones the «Подати» plan offers get a name soonest. */
async function fillCompanies(env: Env) {
  const { results } = await env.DB.prepare(
    `SELECT id, url FROM vacancies WHERE company IS NULL AND source = 'djinni' AND status != 'hidden'
     ORDER BY status = 'new' DESC, tier, published_at DESC LIMIT 15`,
  ).all<{ id: string; url: string }>();
  for (const r of results) {
    const res = await fetch(r.url, { headers: UA });
    if (!res.ok) continue;
    const m = (await res.text()).match(/<meta[^>]+property="og:title"[^>]+content="([^"]+)"/i);
    const company = m ? companyFromTitle(m[1]) : null;
    if (company) await env.DB.prepare('UPDATE vacancies SET company = ? WHERE id = ?').bind(company, r.id).run();
  }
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

    if (url.pathname === '/telegram' && req.method === 'POST') {
      if (!env.TELEGRAM_WEBHOOK_SECRET || req.headers.get('x-telegram-bot-api-secret-token') !== env.TELEGRAM_WEBHOOK_SECRET) {
        return new Response('forbidden', { status: 403 });
      }
      return new Response('ok'); // bot commands come next
    }

    if (url.pathname === '/login' && req.method === 'POST') return login(req, env);
    if (url.pathname === '/logout' && req.method === 'POST') return logout();

    const authed = await isAuthed(req, env);
    if (url.pathname.startsWith('/api/')) {
      if (!authed) return Response.json({ error: 'unauthorized' }, { status: 401 });
      return handleApi(req, env, url.pathname, () => collect(env));
    }
    if (url.pathname === '/') return html(authed ? appHtml : loginHtml);
    return new Response('not found', { status: 404 });
  },
};
