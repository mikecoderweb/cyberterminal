import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { SITE, pages } from './seo';

const read = (path: string) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test('seo: sitemap, titles in every language and valid structured data', () => {
  const listed = [...read('public/sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].slice(SITE.length));
  for (const language of ['uz', 'en', 'ru'] as const) {
    assert.deepEqual(Object.keys(pages[language]), listed);
    for (const { title, description } of Object.values(pages[language])) assert.ok(title.includes('CyberTerminal') && description.length > 30);
  }
  const html = read('index.html');
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)![1]);
  assert.equal(data['@graph'][0].name, 'CyberTerminal');
  assert.match(read('public/robots.txt'), new RegExp(`Sitemap: ${SITE}/sitemap.xml`));
});
