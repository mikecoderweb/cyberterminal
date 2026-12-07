// Kiberxavfsizlik yangiliklari va hozir ekspluatatsiya qilinayotgan zaifliklar (CISA KEV).
// Sarlavha va havola olinadi, maqola matni emas; natija 30 daqiqa keshlanadi.
export type NewsItem = { title: string; link: string; source: string; date: string; image?: string };
export type Video = { id: string; title: string; channel: string; date: string };
export type Exploited = { cve: string; vendor: string; product: string; name: string; added: string; ransomware: boolean };
export type NewsData = { updated: string; news: NewsItem[]; videos: Video[]; exploited: Exploited[] };

const FEEDS: [source: string, url: string][] = [
  ['The Hacker News', 'https://feeds.feedburner.com/TheHackersNews'],
  ['Krebs on Security', 'https://krebsonsecurity.com/feed/'],
  ['Dark Reading', 'https://www.darkreading.com/rss.xml'],
  ['CISA', 'https://www.cisa.gov/cybersecurity-advisories/all.xml'],
];
const CHANNELS: [name: string, id: string][] = [
  ['John Hammond', 'UCVeW9qkBjo3zosnqUbG7CFw'],
  ['NetworkChuck', 'UC9x0AN7BWHpCDHSm9NiJFJQ'],
  ['LiveOverflow', 'UClcE-kVhqyiHCcjYwcpfj9w'],
  ['Computerphile', 'UC9-y-6csu5WGm29I7JiwpnA'],
];
const KEV = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
const TTL = 10 * 60 * 1000;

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

const secure = (url: string | undefined) => {
  const clean = decode(url ?? '');
  return /^https:\/\/[^\s"'<>]+$/.test(clean) && clean.length < 600 ? clean : undefined;
};

/** Rasm: media:thumbnail, media:content, enclosure yoki matndagi birinchi <img> */
function imageOf(block: string): string | undefined {
  const raw = block.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  const attr = (re: RegExp) => secure(raw.match(re)?.[1]);
  return (
    attr(/<media:thumbnail[^>]*\burl="([^"]+)"/i) ??
    attr(/<media:content[^>]*\burl="([^"]+)"[^>]*\bmedium="image"/i) ??
    attr(/<enclosure[^>]*\btype="image\/[^"]*"[^>]*\burl="([^"]+)"/i) ??
    attr(/<enclosure[^>]*\burl="([^"]+)"[^>]*\btype="image\//i) ??
    attr(/<img[^>]*\bsrc=(?:"|&quot;)([^"&]+)/i)
  );
}

export function parseVideos(xml: string, channel: string): Video[] {
  const out: Video[] = [];
  for (const match of xml.matchAll(/<entry>[\s\S]*?<\/entry>/gi)) {
    const block = match[0];
    const id = tag(block, 'yt:videoId').trim();
    const title = decode(tag(block, 'title')).slice(0, 200);
    const time = Date.parse(tag(block, 'published'));
    if (/^[\w-]{11}$/.test(id) && title && !Number.isNaN(time)) out.push({ id, title, channel, date: new Date(time).toISOString() });
  }
  return out;
}

export function parseFeed(xml: string, source: string): NewsItem[] {
  const items: NewsItem[] = [];
  for (const match of xml.matchAll(/<item[\s>][\s\S]*?<\/item>/gi)) {
    const block = match[0];
    const title = decode(tag(block, 'title')).slice(0, 220);
    const link = decode(tag(block, 'link'));
    const time = Date.parse(decode(tag(block, 'pubDate')) || decode(tag(block, 'dc:date')));
    if (!title || !/^https?:\/\//.test(link) || Number.isNaN(time)) continue;
    items.push({ title, link, source, date: new Date(time).toISOString(), image: imageOf(block) });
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
  const [feeds, videoFeeds, kev] = await Promise.all([
    Promise.all(FEEDS.map(async ([source, url]) => parseFeed(await get(url), source).slice(0, 12)).map((p) => p.catch(() => [] as NewsItem[]))),
    Promise.all(CHANNELS.map(async ([name, id]) => parseVideos(await get(`https://www.youtube.com/feeds/videos.xml?channel_id=${id}`), name).slice(0, 4)).map((p) => p.catch(() => [] as Video[]))),
    get(KEV).then((text) => parseKev(JSON.parse(text))).catch(() => [] as Exploited[]),
  ]);
  const news = feeds.flat().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30);
  const videos = videoFeeds.flat().sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12);
  return { updated: new Date().toISOString(), news, videos, exploited: kev };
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
        if (fresh.news.length || fresh.videos.length || fresh.exploited.length) {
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
