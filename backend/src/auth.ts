import type { Env } from './types.ts';

// Simple password gate: one password (Worker secret BOARD_PASSWORD) -> signed session cookie.
const COOKIE = 'offer_session';
const DAYS = 30;
const enc = new TextEncoder();

async function key(env: Env) {
  return crypto.subtle.importKey('raw', enc.encode(`session:${env.BOARD_PASSWORD}`), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

async function sign(env: Env, payload: string) {
  return hex(await crypto.subtle.sign('HMAC', await key(env), enc.encode(payload)));
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function isAuthed(req: Request, env: Env) {
  if (!env.BOARD_PASSWORD) return false;
  const m = (req.headers.get('cookie') ?? '').match(new RegExp(`${COOKIE}=(\\d+)\\.([a-f0-9]{64})`));
  if (!m) return false;
  const [, exp, sig] = m;
  if (Number(exp) < Date.now()) return false;
  return safeEqual(sig, await sign(env, exp));
}

export async function login(req: Request, env: Env): Promise<Response> {
  const form = await req.formData();
  const pass = String(form.get('password') ?? '');
  if (!env.BOARD_PASSWORD || !safeEqual(pass, env.BOARD_PASSWORD)) {
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return Response.redirect(new URL('/?e=1', req.url).toString(), 303);
  }
  const exp = String(Date.now() + DAYS * 864e5);
  return new Response(null, {
    status: 303,
    headers: {
      location: '/',
      'set-cookie': `${COOKIE}=${exp}.${await sign(env, exp)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DAYS * 86400}`,
    },
  });
}

export function logout(): Response {
  return new Response(null, { status: 303, headers: { location: '/', 'set-cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Strict` } });
}
