import type { Env } from './types.ts';
import { score, agencyFlag } from './score.ts';
import { tailorCv } from './tailor.ts';

export const STATUSES = ['new', 'applied', 'recruiter', 'tech', 'offer', 'rejected', 'hidden'] as const;
export const DRAFT_KINDS = ['cv_en', 'cv_pl', 'cover_letter', 'form_answers', 'interview_prep'] as const;

const SETTING_KEYS = ['base_cv_en', 'base_cv_pl', 'form_answers', 'profile', 'events', 'gcal_busy', 'gcal_synced', 'tasks', 'plan_hidden'];

const bad = (msg: string, status = 400) => Response.json({ error: msg }, { status });

export async function handleApi(req: Request, env: Env, path: string, collect: () => Promise<number>): Promise<Response> {
  const parts = path.split('/').filter(Boolean).slice(1).map(decodeURIComponent); // drop "api"

  // GET /api/vacancies
  if (parts.length === 1 && parts[0] === 'vacancies' && req.method === 'GET') {
    const { results } = await env.DB.prepare(
      `SELECT v.id, v.source, v.url, v.title, v.company, v.location, v.remote, v.salary, v.score, v.tier, v.reasons,
              v.agency_flag, v.status, v.collected_at, v.published_at, a.next_step, a.next_at, a.note, a.applied_at, a.updated_at,
              (SELECT group_concat(kind) FROM drafts d WHERE d.vacancy_id = v.id) AS draft_kinds
       FROM vacancies v LEFT JOIN applications a ON a.vacancy_id = v.id
       WHERE v.status != 'hidden' ORDER BY v.score DESC, v.collected_at DESC LIMIT 500`,
    ).all();
    return Response.json(results);
  }

  // POST /api/vacancies  (manual add, e.g. from LinkedIn)
  if (parts.length === 1 && parts[0] === 'vacancies' && req.method === 'POST') {
    const b = await req.json<{ url?: string; title?: string; company?: string; location?: string; description?: string }>();
    if (!b.url || !b.title) return bad('url і title обовʼязкові');
    const raw = { source: 'manual', externalId: b.url, url: b.url, title: b.title, company: b.company, location: b.location, description: b.description };
    const s = score(raw);
    const id = `manual:${b.url}`;
    await env.DB.prepare(
      `INSERT OR IGNORE INTO vacancies (id, source, url, title, company, location, description, score, tier, reasons, agency_flag)
       VALUES (?1, 'manual', ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10)`,
    ).bind(id, b.url, b.title, b.company ?? null, b.location ?? null, b.description ?? null, s.score, s.tier ?? 'B',
      JSON.stringify(s.excluded ? [`увага: ${s.excluded}`, ...s.reasons] : s.reasons), agencyFlag(raw)).run();
    return Response.json({ id });
  }

  // GET/PUT /api/settings/:key  (base CVs, standard answers)
  if (parts[0] === 'settings' && parts[1]) {
    if (!SETTING_KEYS.includes(parts[1])) return bad('bad key');
    if (req.method === 'GET') {
      const r = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(parts[1]).first<{ value: string }>();
      return Response.json({ value: r?.value ?? '' });
    }
    if (req.method === 'PUT') {
      const b = await req.json<{ value?: string }>();
      await env.DB.prepare(
        `INSERT INTO settings (key, value) VALUES (?1, ?2) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
      ).bind(parts[1], b.value ?? '').run();
      return Response.json({ ok: true });
    }
  }

  // Networking tracker (manual; LinkedIn actions are never automated)
  if (parts[0] === 'networking') {
    if (parts.length === 1 && req.method === 'GET') {
      const { results } = await env.DB.prepare(
        `SELECT id, name, company, role, why, profile_url, sent_on, status FROM networking ORDER BY (sent_on IS NOT NULL), id DESC LIMIT 300`,
      ).all();
      const today = await env.DB.prepare(`SELECT count(*) AS n FROM networking WHERE sent_on = date('now')`).first<{ n: number }>();
      return Response.json({ people: results, today: today?.n ?? 0 });
    }
    if (parts.length === 1 && req.method === 'POST') {
      const b = await req.json<{ name?: string; company?: string; role?: string; why?: string; profile_url?: string }>();
      if (!b.name) return bad('name обовʼязкове');
      const r = await env.DB.prepare(
        `INSERT INTO networking (name, company, role, why, profile_url, created_at) VALUES (?, ?, ?, ?, ?, datetime('now'))`,
      ).bind(b.name, b.company ?? null, b.role ?? null, b.why ?? null, b.profile_url ?? null).run();
      return Response.json({ id: r.meta.last_row_id });
    }
    if (parts.length === 2 && req.method === 'PATCH') {
      const b = await req.json<{ sent?: boolean }>();
      await env.DB.prepare(`UPDATE networking SET sent_on = CASE WHEN ?1 THEN date('now') END, status = CASE WHEN ?1 THEN 'sent' ELSE 'todo' END WHERE id = ?2`)
        .bind(b.sent ? 1 : 0, Number(parts[1])).run();
      return Response.json({ ok: true });
    }
    if (parts.length === 2 && req.method === 'DELETE') {
      await env.DB.prepare('DELETE FROM networking WHERE id = ?').bind(Number(parts[1])).run();
      return Response.json({ ok: true });
    }
  }

  // POST /api/collect
  if (parts.length === 1 && parts[0] === 'collect' && req.method === 'POST') {
    return Response.json({ added: await collect() });
  }

  if (parts[0] !== 'vacancies' || !parts[1]) return bad('not found', 404);
  const id = parts[1];

  // GET /api/vacancies/:id
  if (parts.length === 2 && req.method === 'GET') {
    const v = await env.DB.prepare(
      `SELECT v.*, a.next_step, a.next_at, a.note, a.applied_at FROM vacancies v LEFT JOIN applications a ON a.vacancy_id = v.id WHERE v.id = ?`,
    ).bind(id).first();
    if (!v) return bad('not found', 404);
    const { results } = await env.DB.prepare('SELECT kind, body, created_at FROM drafts WHERE vacancy_id = ?').bind(id).all();
    return Response.json({ ...v, drafts: results });
  }

  // PATCH /api/vacancies/:id  {status?, note?, next_step?, next_at?}  ('' clears next_at)
  if (parts.length === 2 && req.method === 'PATCH') {
    const b = await req.json<{ status?: string; note?: string; next_step?: string; next_at?: string }>();
    if (b.next_at && !/^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(b.next_at)) return bad('bad next_at');
    const stmts: D1PreparedStatement[] = [];
    if (b.status !== undefined) {
      if (!(STATUSES as readonly string[]).includes(b.status)) return bad('bad status');
      stmts.push(env.DB.prepare('UPDATE vacancies SET status = ? WHERE id = ?').bind(b.status, id));
    }
    stmts.push(env.DB.prepare(
      `INSERT INTO applications (vacancy_id, applied_at, next_step, note, next_at, updated_at)
       VALUES (?1, CASE WHEN ?2 = 'applied' THEN datetime('now') END, ?3, ?4, NULLIF(?5, ''), datetime('now'))
       ON CONFLICT(vacancy_id) DO UPDATE SET
         applied_at = COALESCE(applications.applied_at, CASE WHEN ?2 = 'applied' THEN datetime('now') END),
         next_step = COALESCE(?3, applications.next_step),
         note = COALESCE(?4, applications.note),
         next_at = CASE WHEN ?5 IS NULL THEN applications.next_at ELSE NULLIF(?5, '') END,
         updated_at = datetime('now')`,
    ).bind(id, b.status ?? null, b.next_step ?? null, b.note ?? null, b.next_at ?? null));
    await env.DB.batch(stmts);
    return Response.json({ ok: true });
  }

  // POST /api/vacancies/:id/tailor  -> rebuilds cv_en / cv_pl from base CVs for this vacancy
  if (parts.length === 3 && parts[2] === 'tailor' && req.method === 'POST') {
    const v = await env.DB.prepare('SELECT title, description FROM vacancies WHERE id = ?').bind(id).first<{ title: string; description: string | null }>();
    if (!v) return bad('not found', 404);
    const res = await tailorDrafts(env, id, v, true);
    if (!Object.keys(res.cv).length) return bad('no base cv');
    return Response.json(res);
  }

  // PUT /api/vacancies/:id/drafts/:kind  {body}
  if (parts.length === 4 && parts[2] === 'drafts' && req.method === 'PUT') {
    if (!(DRAFT_KINDS as readonly string[]).includes(parts[3])) return bad('bad kind');
    const b = await req.json<{ body?: string }>();
    await env.DB.prepare(
      `INSERT INTO drafts (vacancy_id, kind, body) VALUES (?1, ?2, ?3)
       ON CONFLICT(vacancy_id, kind) DO UPDATE SET body = excluded.body, created_at = datetime('now')`,
    ).bind(id, parts[3], b.body ?? '').run();
    return Response.json({ ok: true });
  }

  return bad('not found', 404);
}

/** Writes tailored cv_en/cv_pl drafts. overwrite=false keeps drafts she already edited. */
export async function tailorDrafts(env: Env, id: string, v: { title: string; description: string | null }, overwrite: boolean) {
  const cv: Record<string, string> = {};
  const matched = new Set<string>();
  for (const lang of ['en', 'pl']) {
    const base = await env.DB.prepare('SELECT value FROM settings WHERE key = ?').bind(`base_cv_${lang}`).first<{ value: string }>();
    if (!base?.value?.trim()) continue;
    const t = tailorCv(base.value, v);
    t.matched.forEach((m) => matched.add(m));
    cv[`cv_${lang}`] = t.text;
    await env.DB.prepare(
      overwrite
        ? `INSERT INTO drafts (vacancy_id, kind, body) VALUES (?1, ?2, ?3)
           ON CONFLICT(vacancy_id, kind) DO UPDATE SET body = excluded.body, created_at = datetime('now')`
        : `INSERT OR IGNORE INTO drafts (vacancy_id, kind, body) VALUES (?1, ?2, ?3)`,
    ).bind(id, `cv_${lang}`, t.text).run();
  }
  return { cv, matched: [...matched] };
}
