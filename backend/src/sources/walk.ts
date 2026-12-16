// Job sites change their JSON often. Instead of hard-coding one path, walk the whole
// payload and pick objects that look like job offers.
export function findObjects(root: unknown, looksLike: (o: Record<string, unknown>) => boolean, limit = 500): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = [];
  const seen = new Set<unknown>();
  const stack: unknown[] = [root];
  while (stack.length && out.length < limit) {
    const cur = stack.pop();
    if (!cur || typeof cur !== 'object' || seen.has(cur)) continue;
    seen.add(cur);
    if (Array.isArray(cur)) { for (let i = cur.length - 1; i >= 0; i--) stack.push(cur[i]); continue; }
    const o = cur as Record<string, unknown>;
    if (looksLike(o)) { out.push(o); continue; }
    for (const v of Object.values(o)) if (v && typeof v === 'object') stack.push(v);
  }
  return out;
}

export const str = (v: unknown) => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined);

export const UA = { 'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36', 'accept-language': 'pl,en;q=0.8' };

// Same marketing/growth keywords everywhere; the scorer does the fine filtering.
// Her roles first (JustJoin uses only the first 8). No "user acquisition": she does not want those jobs.
export const KEYWORDS = ['product marketing', 'growth marketing', 'growth manager', 'pmm', 'lifecycle', 'marketing manager', 'retention', 'monetization', 'onboarding', 'activation', 'go-to-market', 'web2app', 'subscription', 'product growth'];
