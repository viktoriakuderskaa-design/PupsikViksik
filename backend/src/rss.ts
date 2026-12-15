// Minimal RSS parser (Workers have no DOMParser).
export interface RssItem { title: string; link: string; guid: string; description: string; pubDate?: string }

const tag = (xml: string, name: string) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decode(m[1].replace(/^<!\[CDATA\[|\]\]>$/g, '').trim()) : '';
};

// Feeds sometimes escape twice ("R&amp;amp;D"), so decode until nothing changes.
const once = (s: string) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
export const decode = (s: string) => {
  for (let i = 0; i < 3; i++) { const d = once(s); if (d === s) break; s = d; }
  return s;
};

export const stripHtml = (s: string) => s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

export function parseRss(xml: string): RssItem[] {
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/gi)].map(([, it]) => ({
    title: tag(it, 'title'),
    link: tag(it, 'link'),
    guid: tag(it, 'guid') || tag(it, 'link'),
    description: stripHtml(tag(it, 'description')),
    pubDate: tag(it, 'pubDate') || undefined,
  }));
}
