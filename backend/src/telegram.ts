import type { Env } from './types.ts';

export async function sendTelegram(env: Env, text: string) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return; // bot not configured yet
  await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, parse_mode: 'HTML', disable_web_page_preview: true }),
  });
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export function digest(rows: { title: string; company: string | null; url: string; score: number; tier: string }[]) {
  if (!rows.length) return 'Сьогодні нових збігів немає.';
  const lines = rows.map((r) => `${r.tier === 'A' ? '⭐' : '•'} <a href="${r.url}">${esc(r.title)}</a>${r.company ? ` — ${esc(r.company)}` : ''} (${r.score})`);
  return `<b>Привіт! ${rows.length} нових вакансій</b>\n\n${lines.join('\n')}`;
}
