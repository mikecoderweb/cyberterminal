// Kiberxavfsizlik yangiliklari va hozir ekspluatatsiya qilinayotgan zaifliklar (CISA KEV).
// Sarlavha va havola olinadi, maqola matni emas; natija 30 daqiqa keshlanadi.
export type NewsItem = { title: string; link: string; source: string; date: string };
export type Exploited = { cve: string; vendor: string; product: string; name: string; added: string; ransomware: boolean };
export type NewsData = { updated: string; news: NewsItem[]; exploited: Exploited[] };

const FEEDS: [source: string, url: string][] = [
  ['The Hacker News', 'https://feeds.feedburner.com/TheHackersNews'],
  ['Krebs on Security', 'https://krebsonsecurity.com/feed/'],
  ['Dark Reading', 'https://www.darkreading.com/rss.xml'],
  ['CISA', 'https://www.cisa.gov/cybersecurity-advisories/all.xml'],
];
const KEV = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
const TTL = 30 * 60 * 1000;

const entities: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const decode = (text: string) =>
  text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([\da-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, name) => entities[name.toLowerCase()] ?? m)
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

const tag = (xml: string, name: string) => xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))?.[1] ?? '';

export function parseFeed(xml: string, source: string): NewsItem[] {
  const items: NewsItem[] = [];
  for (const match of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const block = match[0];
    const title = decode(tag(block, 'title')).slice(0, 220);
    const link = decode(tag(block, 'link'));
    const time = Date.parse(decode(tag(block, 'pubDate')) || decode(tag(block, 'dc:date')));
    if (!title || !/^https?:\/\//.test(link) || Number.isNaN(time)) continue;
    items.push({ title, link, source, date: new Date(time).toISOString() });
  }
  return items;
}

export function parseKev(json: unknown, limit = 10): Exploited[] {
  const list = (json as { vulnerabilities?: Record<string, string>[] })?.vulnerabilities;
  if (!Array.isArray(list)) return [];
  return list
    .filter((v) => v.cveID && v.dateAdded)
    .sort((a, b) => (a.dateAdded < b.dateAdded ? 1 : a.dateAdded > b.dateAdded ? -1 : 0))
    .slice(0, limit)
    .map((v) => ({
      cve: v.cveID,
      vendor: String(v.vendorProject ?? '').slice(0, 60),
      product: String(v.product ?? '').slice(0, 80),
      name: String(v.vulnerabilityName ?? '').slice(0, 160),
      added: v.dateAdded,
      ransomware: v.knownRansomwareCampaignUse === 'Known',
    }));
}

type Get = (url: string) => Promise<string>;
const httpGet: Get = async (url) => {
  const res = await fetch(url, { headers: { 'user-agent': 'CyberTerminal-news/1.0' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(String(res.status));
  return res.text();
};

export async function collect(get: Get = httpGet): Promise<NewsData> {
  const [feeds, kev] = await Promise.all([
    Promise.all(FEEDS.map(async ([source, url]) => parseFeed(await get(url), source).slice(0, 12)).map((p) => p.catch(() => [] as NewsItem[]))),
    get(KEV).then((text) => parseKev(JSON.parse(text))).catch(() => [] as Exploited[]),
  ]);
  const news = feeds.flat().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
  return { updated: new Date().toISOString(), news, exploited: kev };
}

/** Kesh: manba ishlamasa eski natija saqlanadi */
export function newsCache(get: Get = httpGet, now = () => Date.now()) {
  let data: NewsData | null = null;
  let at = 0;
  let pending: Promise<NewsData | null> | null = null;
  return async (): Promise<NewsData | null> => {
    if (data && now() - at < TTL) return data;
    pending ??= collect(get)
      .then((fresh) => {
        if (fresh.news.length || fresh.exploited.length) {
          data = fresh;
          at = now();
        }
        return data;
      })
      .finally(() => {
        pending = null;
      });
    return pending;
  };
}
