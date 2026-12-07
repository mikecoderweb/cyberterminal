import assert from 'node:assert/strict';
import test from 'node:test';
import { collect, newsCache, parseFeed, parseKev, parseVideos } from './news';

const rss = `<rss><channel>
<item><title><![CDATA[Big &amp; bad <b>breach</b>]]></title><link>https://example.com/a</link><media:thumbnail url="https://img.example.com/a.jpg"/><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate></item>
<item><title>Evil</title><link>javascript:alert(1)</link><pubDate>Mon, 07 Dec 2026 11:00:00 GMT</pubDate></item>
<item><title>No date</title><link>https://example.com/b</link></item>
</channel></rss>`;
const kev = JSON.stringify({ vulnerabilities: [
  { cveID: 'CVE-1', vendorProject: 'A', product: 'P', vulnerabilityName: 'old', dateAdded: '2026-01-01', knownRansomwareCampaignUse: 'Unknown' },
  { cveID: 'CVE-2', vendorProject: 'B', product: 'Q', vulnerabilityName: 'new', dateAdded: '2026-12-01', knownRansomwareCampaignUse: 'Known' },
] });

test('feed parsing keeps only safe, dated items and strips markup', () => {
  const items = parseFeed(rss, 'X');
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'Big & bad breach');
  assert.equal(items[0].source, 'X');
  assert.equal(items[0].image, 'https://img.example.com/a.jpg');
  assert.equal(parseFeed('<item><title>t</title><link>https://e.com</link><pubDate>Mon, 07 Dec 2026 10:00:00 GMT</pubDate><description><![CDATA[<img src="http://insecure/x.png">]]></description></item>', 'X')[0].image, undefined);
  assert.equal(parseVideos('<entry><yt:videoId>abcdefghijk</yt:videoId><title>V</title><published>2026-12-01T10:00:00+00:00</published></entry><entry><yt:videoId>bad</yt:videoId><title>X</title><published>2026-12-01T10:00:00+00:00</published></entry>', 'C').length, 1);
});

test('KEV: newest first, ransomware flag', () => {
  const list = parseKev(JSON.parse(kev));
  assert.deepEqual(list.map((v) => v.cve), ['CVE-2', 'CVE-1']);
  assert.equal(list[0].ransomware, true);
  assert.deepEqual(parseKev(null), []);
});

test('collect survives failing sources; cache serves stale data', async () => {
  let down = false;
  const get = async (url: string) => {
    if (down) throw new Error('down');
    if (url.includes('known_exploited')) return kev;
    if (url.includes('TheHackersNews')) return rss;
    throw new Error('blocked');
  };
  const data = await collect(get);
  assert.equal(data.news.length, 1);
  assert.equal(data.exploited.length, 2);
  let time = 0;
  const load = newsCache(get, () => time);
  assert.ok(await load());
  down = true;
  time = 31 * 60 * 1000;
  assert.equal((await load())?.exploited.length, 2);
});
